import Conf from 'conf';

const config = new Conf({
  projectName: 'send-commit-to',
  schema: {
    repoPath: {
      type: 'string',
      default: ''
    },
    authorEmail: {
      type: 'string',
      default: ''
    },
    branch: {
      type: 'string',
      default: 'main'
    },
    lastRunDate: {
      type: 'string',
      default: ''
    },
    processedCommits: {
      type: 'array',
      default: [],
      items: {
        type: 'string'
      }
    }
  }
});

/**
 * Check if configuration exists
 */
export function hasConfig() {
  return config.get('repoPath') !== '' && config.get('authorEmail') !== '';
}

/**
 * Get all saved configuration
 */
export function getConfig() {
  return {
    repoPath: config.get('repoPath'),
    authorEmail: config.get('authorEmail'),
    branch: config.get('branch'),
    lastRunDate: config.get('lastRunDate'),
    processedCommits: config.get('processedCommits')
  };
}

/**
 * Save configuration
 */
export function saveConfig(data) {
  if (data.repoPath !== undefined) config.set('repoPath', data.repoPath);
  if (data.authorEmail !== undefined) config.set('authorEmail', data.authorEmail);
  if (data.branch !== undefined) config.set('branch', data.branch);
  if (data.lastRunDate !== undefined) config.set('lastRunDate', data.lastRunDate);
  if (data.processedCommits !== undefined) config.set('processedCommits', data.processedCommits);
}

/**
 * Update last run date to current time
 */
export function updateLastRunDate() {
  const now = new Date().toISOString();
  config.set('lastRunDate', now);
  return now;
}

/**
 * Add a commit hash to processed list
 */
export function addProcessedCommit(hash) {
  const processed = config.get('processedCommits') || [];
  if (!processed.includes(hash)) {
    processed.push(hash);
    config.set('processedCommits', processed);
  }
}

/**
 * Check if a commit was already processed
 */
export function isCommitProcessed(hash) {
  const processed = config.get('processedCommits') || [];
  return processed.includes(hash);
}

/**
 * Clear all configuration
 */
export function clearConfig() {
  config.clear();
}

/**
 * Get config file path (useful for debugging)
 */
export function getConfigPath() {
  return config.path;
}
