import { 
  createClientInDb, 
  getClientByGmailFromDb, 
  getHighestClientCodeFromDb 
} from '../../data/queries/clientQueries';
import { generateClientCode } from '../../utils/generateCode';
import { logger } from '../../utils/logger';

export interface CreateClientParams {
  name: string;
  gmail: string;
}

export async function createClient(params: CreateClientParams) {
  const name = params.name ? params.name.trim() : '';
  const gmail = params.gmail ? params.gmail.trim().toLowerCase() : '';

  logger.info(`Service: Creating client request: name="${name}", gmail="${gmail}"`);
  
  if (!name) {
    throw new Error('Client name is required.');
  }
  
  if (!gmail) {
    throw new Error('Client Gmail address is required.');
  }

  // Robust email format check
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(gmail)) {
    throw new Error('Invalid Gmail address format.');
  }

  // Check for duplicate Gmail (using helper, fallback-safe)
  const existingClient = await getClientByGmailFromDb(gmail);

  if (existingClient) {
    throw new Error(`Client with Gmail address "${gmail}" already exists.`);
  }

  // Retries loop for concurrent code generation collisions
  let retries = 5;
  let attempt = 0;

  while (retries > 0) {
    attempt++;
    // Get highest client code (using helper, fallback-safe)
    const highestCode = await getHighestClientCodeFromDb();

    let nextNumber = 1;
    if (highestCode) {
      const match = highestCode.match(/CLI-(\d+)/);
      if (match) {
        nextNumber = parseInt(match[1], 10) + 1;
      }
    }

    const nextCode = generateClientCode(nextNumber);
    logger.info(`Service: Calculated next code: ${nextCode} (attempt ${attempt})`);

    try {
      const newClient = await createClientInDb({
        clientCode: nextCode,
        name,
        gmail,
      });

      logger.info(`Service: Successfully created client ${newClient.name} with code ${newClient.clientCode}`);
      return newClient;
    } catch (error: any) {
      // Prisma unique constraint violation code is P2002
      const isUniqueCollision = error.code === 'P2002' && 
        (error.meta?.target?.includes('clientCode') || error.message?.includes('clientCode'));
      
      if (isUniqueCollision && retries > 1) {
        logger.warn(`Concurrency collision detected on clientCode: ${nextCode}. Retrying...`);
        retries--;
        // Small backoff
        await new Promise(resolve => setTimeout(resolve, Math.random() * 50 + 10));
        continue;
      }
      
      // If duplicate Gmail unique collision
      if (error.code === 'P2002' && (error.meta?.target?.includes('gmail') || error.message?.includes('gmail'))) {
        throw new Error(`Client with Gmail address "${gmail}" already exists.`);
      }

      logger.error('Service: Error during client creation', error);
      throw error;
    }
  }

  throw new Error('Failed to allocate a unique client code due to persistent concurrency conflicts.');
}
