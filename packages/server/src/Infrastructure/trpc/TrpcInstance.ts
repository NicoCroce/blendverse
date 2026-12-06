import { initTRPC, TRPCError } from '@trpc/server';
import * as trpcExpress from '@trpc/server/adapters/express';
import { verifyTokenInHeader } from '../Auth/Auth';
import { verifyToken } from '@server/Infrastructure/utils/JWT';
import { logger, loggerContext } from '@server/Infrastructure/utils/pino';
import { RequestContext } from '@server/Application';

// created for each request
export const createContext = ({
  req,
  res,
}: trpcExpress.CreateExpressContextOptions) => {
  const _requestContext = {
    userId: res.getHeader('userId') as number,
    requestId: res.getHeader('requestId') as string,
  };

  const requestContext = new RequestContext(
    _requestContext.userId,
    _requestContext.requestId,
    0, // placeholder: protectedProcedure lo reemplaza por el ownerId verificado del JWT
  );

  logger.info('\n\n=================================\n');
  loggerContext(requestContext).info(
    `START REQUEST[${_requestContext.requestId}] => ${req.method} - ${decodeURIComponent(req.url)}`,
  );

  return {
    cookies: req.cookies,
    res,
    requestContext,
  };
};

type Context = Awaited<ReturnType<typeof createContext>>;

/**
 * Initialization of tRPC backend
 * Should be done only once per backend!
 */
const t = initTRPC.context<Context>().create({
  errorFormatter(opts) {
    //** Return message, code and httpStatus */
    const { shape } = opts;
    const { code, httpStatus } = shape.data;
    return {
      ...shape,
      data: {
        code,
        httpStatus,
      },
    };
  },
});

const protectedProcedure = t.procedure.use(async function isAuthed(opts) {
  const { ctx } = opts;
  const token = verifyTokenInHeader(ctx.cookies) as string;
  if (!token) {
    throw new TRPCError({
      message: 'Token not provided',
      code: 'UNAUTHORIZED',
    });
  }

  let dataToken;

  try {
    dataToken = (await verifyToken(token)) as { id: number; ownerId: number };
  } catch {
    throw new TRPCError({
      message: 'Token error',
      code: 'UNAUTHORIZED',
    });
  }

  const userId = dataToken.id;
  const ownerId = dataToken.ownerId;

  // ownerId es readonly: se crea un RequestContext nuevo con la identidad verificada
  const verifiedRequestContext = new RequestContext(
    userId,
    ctx.requestContext.values.requestId,
    ownerId,
  );

  return opts.next({
    ctx: {
      res: ctx.res,
      requestContext: verifiedRequestContext,
    },
  });
});

const { router, procedure } = t;

export { trpcExpress, procedure, router, t, protectedProcedure };
