import { beforeEach, describe, expect, it } from 'vitest';
import { DATABASE_NAME, resetDatabaseConnectionForTests } from '../IndexedDbService';
import { resetCodebaseIdentityForTests, resolveCodebaseId } from '../CodebaseIdentityService';
import { createFakeDirectoryHandle, createTaggedDirectoryHandle } from '../../metadata/__tests__/testUtils';

function deleteFakeDatabase(): Promise<void> {
  return new Promise((resolve) => {
    const request = indexedDB.deleteDatabase(DATABASE_NAME);
    request.onsuccess = () => resolve();
    request.onerror = () => resolve();
    request.onblocked = () => resolve();
  });
}

describe('resolveCodebaseId', () => {
  beforeEach(async () => {
    resetDatabaseConnectionForTests();
    resetCodebaseIdentityForTests();
    await deleteFakeDatabase();
  });

  it('assigns a new id the first time a codebase is selected', async () => {
    const handle = createFakeDirectoryHandle('CompanyProjectA', {});
    const id = await resolveCodebaseId(handle);
    expect(id).toBeTruthy();
  });

  it('reuses the same id when isSameEntry matches a previously stored handle', async () => {
    const firstSelection = createTaggedDirectoryHandle('CompanyProjectA');
    const firstId = await resolveCodebaseId(firstSelection);

    // Simulate re-selecting the identical folder: a separately-built handle object that
    // isSameEntry() recognizes as the same physical directory.
    const reselectedHandle = createTaggedDirectoryHandle('CompanyProjectA');
    const secondId = await resolveCodebaseId(reselectedHandle);

    expect(secondId).toBe(firstId);
  });

  it('assigns a different id for an unrelated codebase', async () => {
    const handleA = createFakeDirectoryHandle('CompanyProjectA', {});
    const handleB = createFakeDirectoryHandle('CompanyProjectB', {});

    const idA = await resolveCodebaseId(handleA);
    const idB = await resolveCodebaseId(handleB);

    expect(idA).not.toBe(idB);
  });
});
