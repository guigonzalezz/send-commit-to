import { simpleGit } from 'simple-git';
import { existsSync } from 'fs';
import { resolve } from 'path';
import { writeFileSync, mkdirSync } from 'fs';
import { dirname } from 'path';

/**
 * Validate if a path is a valid git repository
 */
export async function isValidGitRepo(repoPath) {
  try {
    const absolutePath = resolve(repoPath);
    if (!existsSync(absolutePath)) {
      return { valid: false, error: 'Path does not exist' };
    }
    
    const git = simpleGit(absolutePath);
    const isRepo = await git.checkIsRepo();
    
    if (!isRepo) {
      return { valid: false, error: 'Not a git repository' };
    }
    
    return { valid: true, absolutePath };
  } catch (error) {
    return { valid: false, error: error.message };
  }
}

/**
 * Check if a branch exists in the repository
 */
export async function branchExists(repoPath, branchName) {
  try {
    const git = simpleGit(resolve(repoPath));
    const branches = await git.branch(['-a']);
    
    // Check both local and remote branches
    const allBranches = [
      ...branches.all,
      ...branches.all.map(b => b.replace('remotes/origin/', ''))
    ];
    
    return allBranches.some(b => 
      b === branchName || 
      b === `remotes/origin/${branchName}` ||
      b.endsWith(`/${branchName}`)
    );
  } catch (error) {
    return false;
  }
}

/**
 * Get commits from a repository filtered by author email
 */
export async function getCommitsByAuthor(repoPath, authorEmail, branch, afterDate = null) {
  const git = simpleGit(resolve(repoPath));
  
  const logOptions = [
    branch,
    `--author=${authorEmail}`,
    '--format=%H|%aI|%s',
    '--reverse' // Oldest first, so we recreate in chronological order
  ];
  
  if (afterDate) {
    logOptions.push(`--after=${afterDate}`);
  }
  
  try {
    const result = await git.raw(['log', ...logOptions]);
    
    if (!result || result.trim() === '') {
      return [];
    }
    
    const commits = result.trim().split('\n').map(line => {
      const [hash, date, ...messageParts] = line.split('|');
      return {
        hash: hash.trim(),
        date: date.trim(),
        message: messageParts.join('|').trim()
      };
    });
    
    return commits;
  } catch (error) {
    // Branch might not exist or other error
    if (error.message.includes('unknown revision')) {
      throw new Error(`Branch '${branch}' not found in repository`);
    }
    throw error;
  }
}

/**
 * Get global git user config
 */
export async function getGitUserConfig() {
  const git = simpleGit();
  
  try {
    const name = await git.raw(['config', '--global', 'user.name']);
    const email = await git.raw(['config', '--global', 'user.email']);
    
    return {
      name: name.trim(),
      email: email.trim()
    };
  } catch (error) {
    return {
      name: '',
      email: ''
    };
  }
}

/**
 * Initialize git repository in current directory if not exists
 */
export async function initializeRepo(targetPath) {
  const git = simpleGit(targetPath);
  
  try {
    const isRepo = await git.checkIsRepo();
    if (!isRepo) {
      await git.init();
      return { initialized: true, message: 'Git repository initialized' };
    }
    return { initialized: false, message: 'Git repository already exists' };
  } catch (error) {
    throw new Error(`Failed to initialize git repository: ${error.message}`);
  }
}

/**
 * Create a commit with a specific date
 */
export async function createBackdatedCommit(targetPath, originalHash, originalDate) {
  const git = simpleGit(targetPath);
  
  // Update foo.txt with the commit hash reference
  const fooPath = resolve(targetPath, 'foo.txt');
  
  // Ensure directory exists
  const dir = dirname(fooPath);
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
  }
  
  // Write commit reference to foo.txt
  writeFileSync(fooPath, `commit ${originalHash}\n`);
  
  // Stage the file
  await git.add('foo.txt');
  
  // Create commit with backdated timestamp
  // Using environment variables for both author and committer dates
  const commitMessage = `commit ${originalHash}`;
  
  await git
    .env('GIT_AUTHOR_DATE', originalDate)
    .env('GIT_COMMITTER_DATE', originalDate)
    .commit(commitMessage);
  
  return true;
}

/**
 * Get the current working directory as absolute path
 */
export function getCurrentDirectory() {
  return process.cwd();
}

/**
 * List available branches in a repository
 */
export async function listBranches(repoPath) {
  const git = simpleGit(resolve(repoPath));
  
  try {
    const branches = await git.branch(['-a']);
    return branches.all.map(b => b.replace('remotes/origin/', '')).filter((v, i, a) => a.indexOf(v) === i);
  } catch (error) {
    return [];
  }
}
