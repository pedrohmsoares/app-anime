/// <reference types="node" />
// Ponto de entrada na Vercel: entrega o site e as rotas /api do Expo Router.
const { createRequestHandler } = require("expo-server/adapter/vercel");

module.exports = createRequestHandler({
  build: require("path").join(__dirname, "../dist/server"),
});
