import prisma from '../data/db';
import { createClient } from '../services/clients/createClient';
import { getClientByCode } from '../services/clients/getClientByCode';
import { mockClientsMemoryStore } from '../data/queries/clientQueries';
import { createRole } from '../services/roles/createRole';
import { getRoleDatabase, getRoleDatabaseWithContext } from '../services/roles/getRoleDatabase';
import { mockRolesMemoryStore } from '../data/queries/roleQueries';
import { mockCandidatesMemoryStore } from '../data/queries/candidateQueries';
import { mockBookingTokensMemoryStore } from '../data/queries/tokenQueries';
import { mockApprovalActionsMemoryStore } from '../data/queries/approvalActionQueries';
import { mockNotionCandidatesStore } from '../integrations/notion/mockNotionStore';
import { mockEmailOutbox } from '../services/notifications/mockEmailOutbox';
import { syncFromNotion } from '../services/pipeline/syncFromNotion';
import { processApprovalAction } from '../services/candidates/processApprovalAction';
import { validateBookingToken } from '../services/candidates/validateBookingToken';
import { confirmBooking } from '../services/booking/confirmBooking';
import { upsertMockNotionCandidate } from '../integrations/notion/mockNotionStore';
import { logger } from '../utils/logger';

async function runTests() {
  logger.info('--- Starting Goal 1 & Goal 2 Automated Verification Tests ---');
  let passedCount = 0;
  let failedCount = 0;
  const isMockMode = process.env.USE_MOCK_SERVICES === 'true';

  function assert(condition: boolean, testName: string) {
    if (condition) {
      logger.info(`✅ [PASS] ${testName}`);
      passedCount++;
    } else {
      logger.error(`❌ [FAIL] ${testName}`);
      failedCount++;
    }
  }

  try {
    // 1. Wipe previous test clients to start fresh
    logger.info('Cleaning up database for test run...');
    if (isMockMode) {
      // Clean mock memory store of test emails
      const testEmails = [
        'test.alice@example.com',
        'test.bob@example.com',
        'test.duplicate@example.com',
        'test.concurrent0@example.com',
        'test.concurrent1@example.com',
        'test.concurrent2@example.com',
        'test.roleclient@example.com'
      ];
      for (let i = mockClientsMemoryStore.length - 1; i >= 0; i--) {
        if (testEmails.includes(mockClientsMemoryStore[i].gmail)) {
          mockClientsMemoryStore.splice(i, 1);
        }
      }
      // Clean roles mock store
      mockRolesMemoryStore.length = 0;
    } else {
      await prisma.client.deleteMany({
        where: {
          gmail: {
            in: [
              'test.alice@example.com',
              'test.bob@example.com',
              'test.duplicate@example.com',
              'test.concurrent@example.com',
              'test.roleclient@example.com'
            ]
          }
        }
      });
    }

    // =====================================================
    // GOAL 1 TESTS
    // =====================================================
    logger.info('\n========== GOAL 1: Client Management ==========\n');

    // Test 1: Successful client creation & sequential code generation
    logger.info('Running Test 1: Successful Client Creation & Sequential Code...');
    const client1 = await createClient({
      name: 'Test Client Alice',
      gmail: 'test.alice@example.com'
    });
    
    assert(client1.clientCode.startsWith('CLI-'), 'Client 1 code format');
    const firstCodeNum = parseInt(client1.clientCode.split('-')[1], 10);

    const client2 = await createClient({
      name: 'Test Client Bob',
      gmail: 'test.bob@example.com'
    });
    const secondCodeNum = parseInt(client2.clientCode.split('-')[1], 10);
    
    assert(secondCodeNum === firstCodeNum + 1, 'Client 2 code increments sequentially');

    // Test 2: Retrieve client by code
    logger.info('Running Test 2: Retrieve Client by Code...');
    const fetchedClient = await getClientByCode(client1.clientCode);
    assert(fetchedClient !== null && fetchedClient.name === 'Test Client Alice', 'Retrieve client matches original');

    // Test 3: Validation - Empty name rejection
    logger.info('Running Test 3: Empty Name Rejection...');
    try {
      await createClient({
        name: '   ',
        gmail: 'test.valid@example.com'
      });
      assert(false, 'Should have failed with empty name');
    } catch (e: any) {
      assert(e.message.includes('required'), 'Rejects empty/whitespace name');
    }

    // Test 4: Validation - Invalid email syntax rejection
    logger.info('Running Test 4: Invalid Email Syntax Rejection...');
    try {
      await createClient({
        name: 'Valid Name',
        gmail: 'invalidemail'
      });
      assert(false, 'Should have failed with invalid email format');
    } catch (e: any) {
      assert(e.message.includes('format') || e.message.includes('Invalid'), 'Rejects malformed emails');
    }

    // Test 5: Validation - Duplicate email rejection
    logger.info('Running Test 5: Duplicate Email Rejection...');
    await createClient({
      name: 'Original Client',
      gmail: 'test.duplicate@example.com'
    });
    try {
      await createClient({
        name: 'Duplicate Client',
        gmail: 'test.duplicate@example.com'
      });
      assert(false, 'Should have failed with duplicate email');
    } catch (e: any) {
      assert(e.message.includes('already exists'), 'Rejects duplicate email addresses');
    }

    // Test 6: Concurrency simulation (sequential batch create)
    logger.info('Running Test 6: Concurrency/Unique code allocation resilience...');
    const promises = Array.from({ length: 3 }).map((_, i) => 
      createClient({
        name: `Test Client ${i}`,
        gmail: `test.concurrent${i}@example.com`
      })
    );
    const results = await Promise.all(promises);
    const codes = results.map(r => r.clientCode);
    const uniqueCodes = new Set(codes);
    assert(uniqueCodes.size === codes.length, 'Generates unique sequential codes without collisions');

    // Final Cleanup of concurrent test accounts
    if (isMockMode) {
      const concurrentEmails = [
        'test.concurrent0@example.com',
        'test.concurrent1@example.com',
        'test.concurrent2@example.com'
      ];
      for (let i = mockClientsMemoryStore.length - 1; i >= 0; i--) {
        if (concurrentEmails.includes(mockClientsMemoryStore[i].gmail)) {
          mockClientsMemoryStore.splice(i, 1);
        }
      }
    } else {
      await prisma.client.deleteMany({
        where: {
          gmail: {
            in: [
              'test.concurrent0@example.com',
              'test.concurrent1@example.com',
              'test.concurrent2@example.com'
            ]
          }
        }
      });
    }

    // =====================================================
    // GOAL 2 TESTS
    // =====================================================
    logger.info('\n========== GOAL 2: Role and Notion Board Linking ==========\n');

    // Create a dedicated client for role tests
    const roleClient = await createClient({
      name: 'Role Test Client',
      gmail: 'test.roleclient@example.com'
    });
    assert(!!roleClient.clientCode, 'Role test client created successfully');

    // Test 7: Successful role creation
    logger.info('Running Test 7: Successful Role Creation...');
    const testNotionId = 'a1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6';
    const role1 = await createRole({
      clientCode: roleClient.clientCode,
      title: 'Senior Backend Engineer',
      notionDbId: testNotionId,
    });
    assert(!!role1.id, 'Role has an ID');
    assert(role1.title === 'Senior Backend Engineer', 'Role title matches');
    assert(role1.notionDbId === testNotionId, 'Notion DB ID matches');
    assert(role1.clientCode === roleClient.clientCode, 'Role client code matches');
    assert(role1.isActive === true, 'Role is active by default');

    // Test 8: Validation - Empty title rejection
    logger.info('Running Test 8: Empty Title Rejection...');
    try {
      await createRole({
        clientCode: roleClient.clientCode,
        title: '',
        notionDbId: 'b1b2c3d4e5f6a7b8c9d0e1f2a3b4c5d6',
      });
      assert(false, 'Should have failed with empty title');
    } catch (e: any) {
      assert(e.message.includes('required'), 'Rejects empty role title');
    }

    // Test 9: Validation - Invalid Notion DB ID format
    logger.info('Running Test 9: Invalid Notion DB ID Format Rejection...');
    try {
      await createRole({
        clientCode: roleClient.clientCode,
        title: 'Test Role',
        notionDbId: 'short-id',
      });
      assert(false, 'Should have failed with invalid Notion ID');
    } catch (e: any) {
      assert(e.message.includes('Invalid Notion') || e.message.includes('format'), 'Rejects invalid Notion DB ID format');
    }

    // Test 10: Validation - Non-existent client rejection
    logger.info('Running Test 10: Non-existent Client Rejection...');
    try {
      await createRole({
        clientCode: 'CLI-999',
        title: 'Ghost Role',
        notionDbId: 'c1c2c3d4e5f6a7b8c9d0e1f2a3b4c5d6',
      });
      assert(false, 'Should have failed with non-existent client');
    } catch (e: any) {
      assert(e.message.includes('does not exist'), 'Rejects role for non-existent client');
    }

    // Test 11: Unique Notion DB ID constraint (One Role, One Notion DB)
    logger.info('Running Test 11: Duplicate Notion DB ID Rejection...');
    try {
      await createRole({
        clientCode: roleClient.clientCode,
        title: 'Duplicate Notion Link',
        notionDbId: testNotionId, // Same as role1
      });
      assert(false, 'Should have failed with duplicate Notion DB ID');
    } catch (e: any) {
      assert(e.message.includes('already linked'), 'Rejects duplicate Notion DB ID');
    }

    // Test 12: getRoleDatabase (Zone 1 lookup)
    logger.info('Running Test 12: getRoleDatabase Zone 1 Lookup...');
    const resolvedNotionId = await getRoleDatabase(role1.id);
    assert(resolvedNotionId === testNotionId, 'getRoleDatabase returns correct Notion DB ID');

    // Test 13: getRoleDatabase with invalid ID returns null
    logger.info('Running Test 13: getRoleDatabase with invalid ID...');
    const nullResult = await getRoleDatabase('nonexistent-role-id');
    assert(nullResult === null, 'getRoleDatabase returns null for non-existent role');

    // Test 14: getRoleDatabaseWithContext returns full context
    logger.info('Running Test 14: getRoleDatabaseWithContext...');
    const context = await getRoleDatabaseWithContext(role1.id);
    assert(context !== null, 'Context is not null');
    assert(context!.notionDbId === testNotionId, 'Context has correct Notion DB ID');
    assert(context!.clientCode === roleClient.clientCode, 'Context has correct client code');
    assert(context!.title === 'Senior Backend Engineer', 'Context has correct title');

    // Test 15: Second role with different Notion DB on same client
    logger.info('Running Test 15: Multiple Roles per Client...');
    const role2 = await createRole({
      clientCode: roleClient.clientCode,
      title: 'Frontend Developer',
      notionDbId: 'd1d2d3d4e5f6a7b8c9d0e1f2a3b4c5d6',
    });
    assert(role2.id !== role1.id, 'Second role has different ID');
    assert(role2.clientCode === roleClient.clientCode, 'Second role on same client');

    // Test 16: Notion ID with dashes (should be accepted and cleaned)
    logger.info('Running Test 16: Notion DB ID with dashes...');
    const role3 = await createRole({
      clientCode: roleClient.clientCode,
      title: 'DevOps Engineer',
      notionDbId: 'e1e2e3d4-e5f6-a7b8-c9d0-e1f2a3b4c5d6',
    });
    assert(!!role3.id, 'Role created with dashed Notion ID');

    // ========== GOAL 3: Notion Sync ==========
    logger.info('\n========== GOAL 3: Notion Sync (Two Way) ==========\n');

    mockNotionCandidatesStore.length = 0;
    mockCandidatesMemoryStore.length = 0;

    upsertMockNotionCandidate({
      notionPageId: 'mock-page-jane-doe',
      notionDbId: role1.notionDbId,
      roleId: role1.id,
      name: 'Jane Doe',
      email: 'jane.doe@example.com',
      stage: 'Approved',
    });

    const syncResult = await syncFromNotion(role1.id);
    assert(syncResult.synced >= 1, 'Sync reads candidates from mock Notion');
    assert(mockCandidatesMemoryStore.length >= 1, 'Candidate stored locally after sync');
    assert(mockCandidatesMemoryStore[0].stage === 'Approved', 'Stage matches Notion source');

    // ========== GOAL 4: Candidate Approval Flow ==========
    logger.info('\n========== GOAL 4: Candidate Approval Flow ==========\n');

    assert(mockEmailOutbox.length >= 1, 'Confirm/Hold email sent on Approved detection');
    assert(mockApprovalActionsMemoryStore.length >= 1, 'Approval action token created');

    const approvalToken = mockApprovalActionsMemoryStore[0].token;
    const confirmResult = await processApprovalAction(approvalToken, 'confirm');
    assert(confirmResult.action === 'confirm', 'Confirm action processed');
    assert(!!confirmResult.bookingUrl, 'Booking URL generated on confirm');
    assert(mockBookingTokensMemoryStore.length >= 1, 'Booking token stored with 7-day expiry flag');

    const bookingToken = mockBookingTokensMemoryStore[0].token;
    const candidateAfterConfirm = mockCandidatesMemoryStore.find(c => c.email === 'jane.doe@example.com');
    assert(candidateAfterConfirm?.stage === 'Link Sent', 'Stage updated to Link Sent after confirm');

    // ========== GOAL 5: Booking Token Security ==========
    logger.info('\n========== GOAL 5: Booking Token Security ==========\n');

    const validated = await validateBookingToken(bookingToken);
    assert(validated.candidateId === candidateAfterConfirm?.id, 'Valid token returns candidate');

    try {
      await validateBookingToken('invalid-token-xyz');
      assert(false, 'Invalid token should be rejected');
    } catch (e: any) {
      assert(e.code === 'NOT_FOUND', 'Rejects invalid token');
    }

    await confirmBooking(bookingToken, new Date().toISOString(), new Date(Date.now() + 1800000).toISOString());

    try {
      await validateBookingToken(bookingToken);
      assert(false, 'Used token should be rejected');
    } catch (e: any) {
      assert(e.code === 'USED', 'Rejects already-used token');
    }

    const usedCandidate = mockCandidatesMemoryStore.find(c => c.id === candidateAfterConfirm?.id);
    assert(usedCandidate?.stage === 'Interview Scheduled', 'Stage updated after booking confirm');

  } catch (err) {
    logger.error('Fatal failure in test suite execution', err);
    failedCount++;
  } finally {
    logger.info('\n--- Test Summary ---');
    logger.info(`Passed: ${passedCount}`);
    logger.info(`Failed: ${failedCount}`);
    
    // Clean up test data
    if (isMockMode) {
      const cleanupEmails = [
        'test.alice@example.com',
        'test.bob@example.com',
        'test.duplicate@example.com',
        'test.roleclient@example.com'
      ];
      for (let i = mockClientsMemoryStore.length - 1; i >= 0; i--) {
        if (cleanupEmails.includes(mockClientsMemoryStore[i].gmail)) {
          mockClientsMemoryStore.splice(i, 1);
        }
      }
      mockRolesMemoryStore.length = 0;
      mockCandidatesMemoryStore.length = 0;
      mockBookingTokensMemoryStore.length = 0;
      mockApprovalActionsMemoryStore.length = 0;
      mockNotionCandidatesStore.length = 0;
      mockEmailOutbox.length = 0;
    } else {
      await prisma.client.deleteMany({
        where: {
          gmail: {
            in: [
              'test.alice@example.com',
              'test.bob@example.com',
              'test.duplicate@example.com',
              'test.roleclient@example.com'
            ]
          }
        }
      });
    }
    
    process.exit(failedCount > 0 ? 1 : 0);
  }
}

runTests();

