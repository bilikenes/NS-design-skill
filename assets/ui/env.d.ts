// Lets `import "./tokens.css"` and the @fontsource CSS imports typecheck even
// when the project's tsconfig does not include vite/client.
declare module "*.css";
