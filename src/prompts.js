import prompts from 'prompts';
import chalk from 'chalk';
import { isValidGitRepo, branchExists, listBranches } from './git.js';

/**
 * Configure prompts to handle cancellation gracefully
 */
function setupPrompts() {
  prompts.override({});
}

/**
 * Ask if user wants to use saved configuration
 */
export async function askUseSavedConfig() {
  setupPrompts();
  
  const response = await prompts({
    type: 'select',
    name: 'choice',
    message: 'What would you like to do?',
    choices: [
      { title: chalk.green('Continue with saved configuration'), value: 'continue' },
      { title: chalk.yellow('Start fresh (new configuration)'), value: 'fresh' },
      { title: chalk.red('Exit'), value: 'exit' }
    ]
  });
  
  return response.choice;
}

/**
 * Ask for repository path
 */
export async function askRepoPath(defaultValue = '') {
  setupPrompts();
  
  // Keep asking until valid path is provided
  while (true) {
    const response = await prompts({
      type: 'text',
      name: 'repoPath',
      message: 'Enter the relative or absolute path to the source repository:',
      initial: defaultValue
    });
    
    if (response.repoPath === undefined) {
      return null; // User cancelled
    }
    
    const value = response.repoPath.trim();
    
    if (!value) {
      console.log(chalk.red('Repository path is required'));
      continue;
    }
    
    const validation = await isValidGitRepo(value);
    if (!validation.valid) {
      console.log(chalk.red(`Invalid repository: ${validation.error}`));
      defaultValue = value; // Keep what they typed as default
      continue;
    }
    
    return value;
  }
}

/**
 * Ask for author email
 */
export async function askAuthorEmail(defaultValue = '') {
  setupPrompts();
  
  const response = await prompts({
    type: 'text',
    name: 'email',
    message: 'Enter the author email to filter commits:',
    initial: defaultValue,
    validate: (value) => {
      if (!value || value.trim() === '') {
        return 'Author email is required';
      }
      
      // Basic email validation
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(value.trim())) {
        return 'Please enter a valid email address';
      }
      
      return true;
    }
  });
  
  return response.email ? response.email.trim() : null;
}

/**
 * Ask for branch name
 */
export async function askBranch(repoPath, defaultValue = 'main') {
  setupPrompts();
  
  // Get available branches for autocomplete
  const branches = await listBranches(repoPath);
  
  console.log(chalk.gray(`\nAvailable branches: ${branches.slice(0, 10).join(', ')}${branches.length > 10 ? '...' : ''}\n`));
  
  // Keep asking until valid branch is provided
  while (true) {
    const response = await prompts({
      type: 'text',
      name: 'branch',
      message: 'Enter the branch name to get commits from:',
      initial: defaultValue
    });
    
    if (response.branch === undefined) {
      return null; // User cancelled
    }
    
    const value = response.branch.trim();
    
    if (!value) {
      console.log(chalk.red('Branch name is required'));
      continue;
    }
    
    const exists = await branchExists(repoPath, value);
    if (!exists) {
      console.log(chalk.red(`Branch '${value}' not found. Available: ${branches.slice(0, 5).join(', ')}`));
      defaultValue = value; // Keep what they typed as default
      continue;
    }
    
    return value;
  }
}

/**
 * Confirm before proceeding
 */
export async function confirmProceed(message = 'Do you want to proceed?') {
  setupPrompts();
  
  const response = await prompts({
    type: 'confirm',
    name: 'proceed',
    message: message,
    initial: true
  });
  
  return response.proceed;
}

/**
 * Ask all setup questions
 */
export async function askSetupQuestions(defaults = {}) {
  const repoPath = await askRepoPath(defaults.repoPath);
  if (!repoPath) return null;
  
  const email = await askAuthorEmail(defaults.authorEmail);
  if (!email) return null;
  
  const branch = await askBranch(repoPath, defaults.branch || 'main');
  if (!branch) return null;
  
  return {
    repoPath,
    authorEmail: email,
    branch
  };
}

/**
 * Display commit count and ask for confirmation
 */
export async function confirmCommitProcessing(count, isRerun = false) {
  setupPrompts();
  
  const message = isRerun 
    ? `Found ${chalk.yellow(count)} new commit(s) since last run. Process them?`
    : `Found ${chalk.yellow(count)} commit(s). Process them?`;
  
  const response = await prompts({
    type: 'confirm',
    name: 'proceed',
    message: message,
    initial: true
  });
  
  return response.proceed;
}
