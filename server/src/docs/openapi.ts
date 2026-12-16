export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'ArcSight API',
    version: '1.0.0',
    description:
      'REST API for ArcSight — FPS Sensitivity Converter & 3D Aim Lab Simulator.'
  },
  servers: [{ url: 'http://localhost:3001', description: 'Local development server' }],
  paths: {
    '/api/health': {
      get: {
        summary: 'Health check',
        responses: {
          '200': { description: 'Service is healthy' }
        }
      }
    },
    '/api/games': {
      get: {
        summary: 'List supported FPS games and yaw constants',
        responses: {
          '200': { description: 'Array of supported games' }
        }
      }
    },
    '/api/convert': {
      post: {
        summary: 'Convert sensitivity between two games preserving cm/360°',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['sourceGameId', 'targetGameId', 'sourceSensitivity', 'sourceDpi', 'targetDpi'],
                properties: {
                  sourceGameId: { type: 'string', example: 'valorant' },
                  targetGameId: { type: 'string', example: 'cs2' },
                  sourceSensitivity: { type: 'number', example: 0.35 },
                  sourceDpi: { type: 'integer', example: 800 },
                  targetDpi: { type: 'integer', example: 800 }
                }
              }
            }
          }
        },
        responses: {
          '200': { description: 'Converted sensitivity metrics' },
          '400': { description: 'Validation error' }
        }
      }
    },
    '/api/profiles': {
      get: {
        summary: 'List saved setup profiles',
        responses: { '200': { description: 'Array of setup profiles' } }
      },
      post: {
        summary: 'Save a new sensitivity & crosshair setup profile',
        responses: {
          '201': { description: 'Profile created' },
          '400': { description: 'Validation error' }
        }
      }
    },
    '/api/profiles/{id}': {
      delete: {
        summary: 'Delete a saved setup profile by ID',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: {
          '200': { description: 'Profile deleted' },
          '404': { description: 'Profile not found' }
        }
      }
    },
    '/api/sessions': {
      get: {
        summary: 'List recent 3D aim simulator sessions',
        parameters: [
          {
            name: 'mode',
            in: 'query',
            required: false,
            schema: { type: 'string', enum: ['gridshot', 'tracking', 'micro'] }
          }
        ],
        responses: { '200': { description: 'Array of aim sessions' } }
      },
      post: {
        summary: 'Record a completed 3D aim simulator session',
        responses: {
          '201': { description: 'Session recorded' },
          '400': { description: 'Validation error' }
        }
      }
    },
    '/api/leaderboard': {
      get: {
        summary: 'Get top 10 leaderboard scores for a training mode',
        parameters: [
          {
            name: 'mode',
            in: 'query',
            required: false,
            schema: { type: 'string', enum: ['gridshot', 'tracking', 'micro'], default: 'gridshot' }
          }
        ],
        responses: { '200': { description: 'Top 10 sessions ordered by score' } }
      }
    }
  }
};
