import { resolve } from 'path';
import {
  displayBanner,
  displaySection,
  displayStep,
  displaySuccess,
  displayError,
  displayWarning,
  displayInfo,
  createSpinner,
  createProgressBar,
  displaySummary,
  displaySavedConfig
} from './ui.js';
import {
  hasConfig,
  getConfig,
  saveConfig,
  updateLastRunDate,
  addProcessedCommit,
  isCommitProcessed
} from './config.js';
import {
  isValidGitRepo,
  getCommitsByAuthor,
  getGitUserConfig,
  initializeRepo,
  createBackdatedCommit,
  getCurrentDirectory
} from './git.js';
import {
  askUseSavedConfig,
  askSetupQuestions,
  confirmCommitProcessing
} from './prompts.js';

const TOTAL_STEPS = 5;

/**
 * Main application entry point
 */
export async function main() {
  try {
    // Display banner
    displayBanner();
    
    let config;
    let isRerun = false;
    
    // Check for existing configuration
    if (hasConfig()) {
      const savedConfig = getConfig();
      displaySavedConfig(savedConfig);
      
      const choice = await askUseSavedConfig();
      
      if (choice === 'exit' || choice === undefined) {
        displayInfo('Goodbye!');
        process.exit(0);
      }
      
      if (choice === 'continue') {
        config = savedConfig;
        isRerun = true;
      } else {
        // Start fresh
        displaySection('New Configuration');
        config = await askSetupQuestions();
      }
    } else {
      displaySection('Initial Setup');
      config = await askSetupQuestions();
    }
    
    // User cancelled
    if (!config) {
      displayWarning('Setup cancelled');
      process.exit(0);
    }
    
    // Step 1: Validate repository
    displayStep(1, TOTAL_STEPS, 'Validating source repository...');
    
    const validation = await isValidGitRepo(config.repoPath);
    if (!validation.valid) {
      displayError(`Invalid repository: ${validation.error}`);
      process.exit(1);
    }
    displaySuccess(`Repository validated: ${validation.absolutePath}`);
    
    // Step 2: Get git user config
    displayStep(2, TOTAL_STEPS, 'Getting git user configuration...');
    
    const gitUser = await getGitUserConfig();
    if (!gitUser.name || !gitUser.email) {
      displayError('Git user not configured. Please run: git config --global user.name "Your Name" && git config --global user.email "your@email.com"');
      process.exit(1);
    }
    displaySuccess(`Git user: ${gitUser.name} <${gitUser.email}>`);
    
    // Step 3: Initialize target repository
    displayStep(3, TOTAL_STEPS, 'Preparing target repository...');
    
    const targetPath = getCurrentDirectory();
    const initResult = await initializeRepo(targetPath);
    displaySuccess(initResult.message);
    
    // Step 4: Fetch commits
    displayStep(4, TOTAL_STEPS, 'Fetching commits from source repository...');
    
    const spinner = createSpinner('Loading commits...');
    spinner.start();
    
    let commits;
    try {
      commits = await getCommitsByAuthor(
        config.repoPath,
        config.authorEmail,
        config.branch,
        isRerun ? config.lastRunDate : null
      );
    } catch (error) {
      spinner.fail(`Failed to fetch commits: ${error.message}`);
      process.exit(1);
    }
    
    spinner.succeed(`Found ${commits.length} commit(s)`);
    
    // Filter out already processed commits
    const newCommits = commits.filter(c => !isCommitProcessed(c.hash));
    
    if (newCommits.length === 0) {
      displayInfo('No new commits to process');
      displaySummary({
        totalCommits: commits.length,
        newCommits: 0,
        skipped: commits.length,
        repoPath: config.repoPath,
        branch: config.branch,
        authorEmail: config.authorEmail
      });
      
      // Save config even if no new commits
      saveConfig(config);
      updateLastRunDate();
      
      process.exit(0);
    }
    
    // Confirm processing
    const proceed = await confirmCommitProcessing(newCommits.length, isRerun);
    if (!proceed) {
      displayWarning('Operation cancelled');
      process.exit(0);
    }
    
    // Step 5: Create commits
    displayStep(5, TOTAL_STEPS, 'Creating commits...');
    
    const progressBar = createProgressBar(newCommits.length);
    let successCount = 0;
    let errorCount = 0;
    
    for (let i = 0; i < newCommits.length; i++) {
      const commit = newCommits[i];
      
      try {
        await createBackdatedCommit(targetPath, commit.hash, commit.date);
        addProcessedCommit(commit.hash);
        successCount++;
      } catch (error) {
        errorCount++;
        // Continue processing other commits
      }
      
      progressBar.update(i + 1);
    }
    
    progressBar.stop();
    
    // Save configuration
    saveConfig(config);
    updateLastRunDate();
    
    // Display summary
    displaySummary({
      totalCommits: commits.length,
      newCommits: successCount,
      skipped: commits.length - newCommits.length + errorCount,
      repoPath: config.repoPath,
      branch: config.branch,
      authorEmail: config.authorEmail
    });
    
    if (errorCount > 0) {
      displayWarning(`${errorCount} commit(s) failed to process`);
    }
    
    displaySuccess('Done! Push this repository to GitHub to update your contribution graph.');
    displayInfo('Run this script again anytime to sync new commits.');
    
  } catch (error) {
    displayError(`An unexpected error occurred: ${error.message}`);
    console.error(error);
    process.exit(1);
  }
}
