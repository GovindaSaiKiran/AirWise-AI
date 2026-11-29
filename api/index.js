import { app } from '../server/index.js';

/**
 * Vercel Serverless Function entrypoint forwarding `/api/*` requests to the Express app.
 * @module api/index
 */

/**
 * Handles incoming Vercel HTTP requests via the shared Express application.
 * @param {import('http').IncomingMessage} req - Incoming HTTP request.
 * @param {import('http').ServerResponse} res - Outgoing HTTP response.
 * @returns {unknown} Express request handler invocation result.
 */
export default function handler(req, res) {
  return app(req, res);
}
