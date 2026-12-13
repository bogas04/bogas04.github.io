const { PHASE_DEVELOPMENT_SERVER } = require("next/constants");

module.exports = (phase) => ({
  output: "export",
  basePath: process.env.NEXT_PUBLIC_PREVIEW_PATH || "",
  distDir: phase === PHASE_DEVELOPMENT_SERVER ? ".next" : "out",
  trailingSlash: true,
  experimental: {
    useTypeScriptCli: true,
  },
});
