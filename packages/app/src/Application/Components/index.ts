// Componentes compartidos: viven en el Design System (paquete @macrosistemassa/blendverse-web,
// instalado con el alias @blendverse/web).
export * from '@blendverse/web';
// La carcasa (Layout) no se exporta acá: carga App y, con ella, todos los dominios.
// Quien la necesita la importa directo, como main.tsx.
export * from './Molecules';
