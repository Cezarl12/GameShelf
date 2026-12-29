import type { JsonObject } from 'swagger-ui-express';

export const openApiSpec: JsonObject = {
  openapi: '3.0.3',
  info: {
    title: 'GameShelf API',
    version: '1.0.0',
    description:
      'Documentația REST API pentru aplicația GameShelf (autentificare JWT, căutare jocuri RAWG, bibliotecă personală și profil utilizator).',
  },
  servers: [
    {
      url: 'http://localhost:3000',
      description: 'Server local de dezvoltare',
    },
  ],
  tags: [
    { name: 'Health', description: 'Verificare stare server' },
    { name: 'Auth', description: 'Înregistrare și autentificare JWT' },
    { name: 'Games', description: 'Căutare și detalii jocuri via RAWG API' },
    { name: 'Library', description: 'Gestionarea bibliotecii personale de jocuri' },
    { name: 'Profile', description: 'Profil utilizator, statistici și ștergere cont (GDPR)' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Token JWT obținut din /api/auth/login sau /api/auth/register',
      },
    },
    schemas: {
      GameStatus: {
        type: 'string',
        enum: ['WANT_TO_PLAY', 'PLAYING', 'COMPLETED'],
      },
      ErrorResponse: {
        type: 'object',
        properties: {
          error: { type: 'string', example: 'VALIDATION_ERROR' },
          message: { type: 'string', example: 'Date de intrare invalide' },
        },
        required: ['error', 'message'],
      },
      User: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          email: { type: 'string', format: 'email', example: 'alice@gameshelf.test' },
          username: { type: 'string', example: 'Alice' },
          avatar_url: { type: 'string', nullable: true, example: null },
          created_at: { type: 'string', format: 'date-time' },
        },
      },
      AuthResponse: {
        type: 'object',
        properties: {
          token: { type: 'string' },
          user: { $ref: '#/components/schemas/User' },
        },
      },
      GameSummary: {
        type: 'object',
        properties: {
          rawgId: { type: 'integer', example: 3328 },
          title: { type: 'string', example: 'The Witcher 3: Wild Hunt' },
          coverUrl: { type: 'string', nullable: true },
          platforms: { type: 'array', items: { type: 'string' }, example: ['PC', 'PlayStation 5'] },
          releaseYear: { type: 'integer', nullable: true, example: 2015 },
          genres: { type: 'array', items: { type: 'string' }, example: ['Action', 'RPG'] },
        },
      },
      GameDetails: {
        allOf: [
          { $ref: '#/components/schemas/GameSummary' },
          {
            type: 'object',
            properties: {
              description: { type: 'string', nullable: true },
              metacritic: { type: 'integer', nullable: true, example: 92 },
            },
          },
        ],
      },
      LibraryItem: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          userId: { type: 'string', format: 'uuid' },
          gameId: { type: 'string', format: 'uuid' },
          status: { $ref: '#/components/schemas/GameStatus' },
          rating: { type: 'integer', minimum: 1, maximum: 10, nullable: true, example: 9 },
          review: { type: 'string', nullable: true, example: 'Poveste excelentă.' },
          addedAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
          game: {
            type: 'object',
            properties: {
              id: { type: 'string', format: 'uuid' },
              rawgId: { type: 'integer', nullable: true, example: 3328 },
              title: { type: 'string', example: 'The Witcher 3: Wild Hunt' },
              coverUrl: { type: 'string', nullable: true },
              platforms: { type: 'array', items: { type: 'string' } },
              releaseYear: { type: 'integer', nullable: true },
              genres: { type: 'array', items: { type: 'string' } },
            },
          },
        },
      },
      PaginatedLibrary: {
        type: 'object',
        properties: {
          items: { type: 'array', items: { $ref: '#/components/schemas/LibraryItem' } },
          total: { type: 'integer', example: 3 },
          page: { type: 'integer', example: 1 },
          limit: { type: 'integer', example: 10 },
          totalPages: { type: 'integer', example: 1 },
        },
      },
      ProfileStats: {
        type: 'object',
        properties: {
          totalGames: { type: 'integer', example: 5 },
          byStatus: {
            type: 'object',
            properties: {
              WANT_TO_PLAY: { type: 'integer', example: 1 },
              PLAYING: { type: 'integer', example: 2 },
              COMPLETED: { type: 'integer', example: 2 },
            },
          },
          averageRating: { type: 'number', nullable: true, example: 8.75 },
        },
      },
    },
  },
  paths: {
    '/api/health': {
      get: {
        tags: ['Health'],
        summary: 'Verifică starea serverului',
        responses: {
          '200': {
            description: 'Serverul funcționează normal',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    status: { type: 'string', example: 'ok' },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/api/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Înregistrare cont nou',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password', 'username'],
                properties: {
                  email: { type: 'string', format: 'email', example: 'user@gameshelf.test' },
                  password: { type: 'string', minLength: 8, example: 'Password123!' },
                  username: { type: 'string', minLength: 2, example: 'GamerOne' },
                },
              },
            },
          },
        },
        responses: {
          '201': {
            description: 'Utilizator creat cu succes',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/AuthResponse' },
              },
            },
          },
          '400': {
            description: 'Date invalide',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
          },
          '409': {
            description: 'Email deja utilizat',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
          },
          '429': {
            description: 'Prea multe cereri (rate limit)',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
          },
        },
      },
    },
    '/api/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Autentificare utilizator existent',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string', format: 'email', example: 'alice@gameshelf.test' },
                  password: { type: 'string', example: 'Password123!' },
                },
              },
            },
          },
        },
        responses: {
          '200': {
            description: 'Autentificare reușită',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/AuthResponse' },
              },
            },
          },
          '400': {
            description: 'Date invalide',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
          },
          '401': {
            description: 'Credențiale incorecte',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
          },
          '429': {
            description: 'Prea multe cereri (rate limit)',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
          },
        },
      },
    },
    '/api/games/search': {
      get: {
        tags: ['Games'],
        summary: 'Caută jocuri în catalogul RAWG',
        parameters: [
          {
            name: 'q',
            in: 'query',
            required: true,
            schema: { type: 'string', minLength: 1 },
            description: 'Termen de căutare',
            example: 'The Witcher 3',
          },
          {
            name: 'page',
            in: 'query',
            required: false,
            schema: { type: 'integer', minimum: 1, default: 1 },
            description: 'Numărul paginii',
          },
        ],
        responses: {
          '200': {
            description: 'Lista jocurilor găsite',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    items: { type: 'array', items: { $ref: '#/components/schemas/GameSummary' } },
                  },
                },
              },
            },
          },
          '400': {
            description: 'Parametri de căutare invalizi',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
          },
          '503': {
            description: 'Serviciul RAWG nu este disponibil',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
          },
        },
      },
    },
    '/api/games/{rawgId}': {
      get: {
        tags: ['Games'],
        summary: 'Obține detalii despre un joc după RAWG ID',
        parameters: [
          {
            name: 'rawgId',
            in: 'path',
            required: true,
            schema: { type: 'integer', minimum: 1 },
            example: 3328,
          },
        ],
        responses: {
          '200': {
            description: 'Detaliile jocului',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/GameDetails' },
              },
            },
          },
          '400': {
            description: 'RAWG ID invalid',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
          },
          '404': {
            description: 'Jocul nu a fost găsit',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
          },
          '503': {
            description: 'Serviciul RAWG nu este disponibil',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
          },
        },
      },
    },
    '/api/library': {
      get: {
        tags: ['Library'],
        summary: 'Listează jocurile din biblioteca utilizatorului (cu filtrare, sortare și paginare)',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: 'status',
            in: 'query',
            required: false,
            schema: { $ref: '#/components/schemas/GameStatus' },
          },
          {
            name: 'platform',
            in: 'query',
            required: false,
            schema: { type: 'string' },
            example: 'PC',
          },
          {
            name: 'genre',
            in: 'query',
            required: false,
            schema: { type: 'string' },
            example: 'RPG',
          },
          {
            name: 'sort',
            in: 'query',
            required: false,
            schema: { type: 'string', enum: ['added_at', 'rating', 'title'], default: 'added_at' },
          },
          {
            name: 'order',
            in: 'query',
            required: false,
            schema: { type: 'string', enum: ['asc', 'desc'], default: 'desc' },
          },
          {
            name: 'page',
            in: 'query',
            required: false,
            schema: { type: 'integer', minimum: 1, default: 1 },
          },
          {
            name: 'limit',
            in: 'query',
            required: false,
            schema: { type: 'integer', minimum: 1, maximum: 50, default: 10 },
          },
        ],
        responses: {
          '200': {
            description: 'Biblioteca paginată',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/PaginatedLibrary' },
              },
            },
          },
          '400': {
            description: 'Parametri de query invalizi',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
          },
          '401': {
            description: 'Neautentificat',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
          },
        },
      },
      post: {
        tags: ['Library'],
        summary: 'Adaugă un joc în biblioteca personală',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['rawgId', 'status'],
                properties: {
                  rawgId: { type: 'integer', example: 3328 },
                  status: { $ref: '#/components/schemas/GameStatus' },
                  rating: { type: 'integer', minimum: 1, maximum: 10, nullable: true, example: 9 },
                  review: { type: 'string', nullable: true, example: 'Merită jucat.' },
                },
              },
            },
          },
        },
        responses: {
          '201': {
            description: 'Joc adăugat în bibliotecă',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/LibraryItem' },
              },
            },
          },
          '400': {
            description: 'Date invalide',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
          },
          '401': {
            description: 'Neautentificat',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
          },
          '409': {
            description: 'Jocul există deja în bibliotecă',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
          },
        },
      },
    },
    '/api/library/{id}': {
      patch: {
        tags: ['Library'],
        summary: 'Actualizează statusul, nota sau recenzia unui joc din bibliotecă',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  status: { $ref: '#/components/schemas/GameStatus' },
                  rating: { type: 'integer', minimum: 1, maximum: 10, nullable: true, example: 10 },
                  review: { type: 'string', nullable: true, example: 'Capodoperă.' },
                },
              },
            },
          },
        },
        responses: {
          '200': {
            description: 'Intrare actualizată',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/LibraryItem' },
              },
            },
          },
          '400': {
            description: 'Date sau ID invalid',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
          },
          '401': {
            description: 'Neautentificat',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
          },
          '403': {
            description: 'Nu ai permisiunea de a modifica această intrare',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
          },
          '404': {
            description: 'Intrarea nu a fost găsită',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
          },
        },
      },
      delete: {
        tags: ['Library'],
        summary: 'Șterge un joc din bibliotecă',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        responses: {
          '204': { description: 'Șters cu succes' },
          '401': {
            description: 'Neautentificat',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
          },
          '403': {
            description: 'Nu ai permisiunea de a șterge această intrare',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
          },
          '404': {
            description: 'Intrarea nu a fost găsită',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
          },
        },
      },
    },
    '/api/me': {
      get: {
        tags: ['Profile'],
        summary: 'Obține profilul utilizatorului autentificat',
        security: [{ bearerAuth: [] }],
        responses: {
          '200': {
            description: 'Datele profilului',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/User' },
              },
            },
          },
          '401': {
            description: 'Neautentificat',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
          },
        },
      },
      patch: {
        tags: ['Profile'],
        summary: 'Actualizează profilul utilizatorului autentificat',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  username: { type: 'string', minLength: 2, example: 'AliceUpdated' },
                  avatarUrl: { type: 'string', format: 'uri', nullable: true },
                },
              },
            },
          },
        },
        responses: {
          '200': {
            description: 'Profil actualizat',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/User' },
              },
            },
          },
          '400': {
            description: 'Date invalide',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
          },
          '401': {
            description: 'Neautentificat',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
          },
        },
      },
      delete: {
        tags: ['Profile'],
        summary: 'Șterge contul utilizatorului și toate datele asociate (GDPR)',
        security: [{ bearerAuth: [] }],
        responses: {
          '204': { description: 'Cont șters cu succes' },
          '401': {
            description: 'Neautentificat',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
          },
        },
      },
    },
    '/api/me/stats': {
      get: {
        tags: ['Profile'],
        summary: 'Obține statisticile bibliotecii utilizatorului',
        security: [{ bearerAuth: [] }],
        responses: {
          '200': {
            description: 'Statistici agregate',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ProfileStats' },
              },
            },
          },
          '401': {
            description: 'Neautentificat',
            content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
          },
        },
      },
    },
  },
};