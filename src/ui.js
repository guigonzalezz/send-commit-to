import chalk from 'chalk';
import figlet from 'figlet';
import cliProgress from 'cli-progress';
import ora from 'ora';

const BORDER_CHAR = '═';
const CORNER_TL = '╔';
const CORNER_TR = '╗';
const CORNER_BL = '╚';
const CORNER_BR = '╝';
const VERTICAL = '║';

/**
 * Get terminal width or default to 80
 */
function getTerminalWidth() {
  return process.stdout.columns || 80;
}

/**
 * Create a horizontal border line
 */
function createBorder(width, left, right) {
  return left + BORDER_CHAR.repeat(width - 2) + right;
}

/**
 * Center text within a given width
 */
function centerText(text, width) {
  const padding = Math.max(0, Math.floor((width - text.length) / 2));
  return ' '.repeat(padding) + text;
}

/**
 * Display the ASCII art banner
 */
export function displayBanner() {
  console.log('\n');
  
  const asciiArt = figlet.textSync('SEND-COMMIT-TO', {
    font: 'Small',
    horizontalLayout: 'fitted',
    verticalLayout: 'default'
  });
  
  const lines = asciiArt.split('\n');
  const maxLineWidth = Math.max(...lines.map(l => l.length));
  const width = Math.max(maxLineWidth + 4, 50);
  
  console.log(chalk.cyan(createBorder(width, CORNER_TL, CORNER_TR)));
  
  lines.forEach(line => {
    const paddedLine = line.padEnd(maxLineWidth);
    const leftPad = Math.floor((width - 2 - maxLineWidth) / 2);
    const rightPad = width - 2 - maxLineWidth - leftPad;
    console.log(chalk.cyan(VERTICAL) + ' '.repeat(leftPad) + chalk.yellow(paddedLine) + ' '.repeat(rightPad) + chalk.cyan(VERTICAL));
  });
  
  console.log(chalk.cyan(VERTICAL) + ' '.repeat(width - 2) + chalk.cyan(VERTICAL));
  
  const subtitle = 'Mirror your contribution history';
  const subLeftPad = Math.floor((width - 2 - subtitle.length) / 2);
  const subRightPad = width - 2 - subtitle.length - subLeftPad;
  console.log(chalk.cyan(VERTICAL) + ' '.repeat(subLeftPad) + chalk.white(subtitle) + ' '.repeat(subRightPad) + chalk.cyan(VERTICAL));
  
  console.log(chalk.cyan(createBorder(width, CORNER_BL, CORNER_BR)));
  console.log('\n');
}

/**
 * Display a section header
 */
export function displaySection(title) {
  const titleWithPadding = ` ${title} `;
  const width = Math.max(titleWithPadding.length + 4, 40);
  const leftPad = Math.floor((width - 2 - titleWithPadding.length) / 2);
  const rightPad = width - 2 - titleWithPadding.length - leftPad;
  
  console.log('\n' + chalk.cyan('┌' + '─'.repeat(width - 2) + '┐'));
  console.log(chalk.cyan('│') + ' '.repeat(leftPad) + chalk.bold.white(titleWithPadding) + ' '.repeat(rightPad) + chalk.cyan('│'));
  console.log(chalk.cyan('└' + '─'.repeat(width - 2) + '┘'));
}

/**
 * Display a step in the process
 */
export function displayStep(stepNumber, totalSteps, message) {
  const stepIndicator = chalk.cyan(`[${stepNumber}/${totalSteps}]`);
  console.log(`\n${stepIndicator} ${chalk.white(message)}`);
}

/**
 * Display a success message
 */
export function displaySuccess(message) {
  console.log(chalk.green('✔ ') + chalk.white(message));
}

/**
 * Display an error message
 */
export function displayError(message) {
  console.log(chalk.red('✖ ') + chalk.red(message));
}

/**
 * Display a warning message
 */
export function displayWarning(message) {
  console.log(chalk.yellow('⚠ ') + chalk.yellow(message));
}

/**
 * Display an info message
 */
export function displayInfo(message) {
  console.log(chalk.blue('ℹ ') + chalk.white(message));
}

/**
 * Create a spinner
 */
export function createSpinner(text) {
  return ora({
    text: chalk.white(text),
    spinner: 'dots',
    color: 'cyan'
  });
}

/**
 * Create a progress bar for commits
 */
export function createProgressBar(total) {
  const bar = new cliProgress.SingleBar({
    format: chalk.cyan('{bar}') + ' | ' + chalk.yellow('{percentage}%') + ' | ' + chalk.white('{value}/{total} commits') + ' | ' + chalk.gray('ETA: {eta}s'),
    barCompleteChar: '█',
    barIncompleteChar: '░',
    hideCursor: true,
    clearOnComplete: false
  });
  
  bar.start(total, 0);
  return bar;
}

/**
 * Display final summary
 */
export function displaySummary(stats) {
  const lines = [
    `Total commits processed: ${stats.totalCommits}`,
    `New commits created: ${stats.newCommits}`,
    `Skipped (already exists): ${stats.skipped}`,
    `Source repository: ${stats.repoPath}`,
    `Branch: ${stats.branch}`,
    `Author filter: ${stats.authorEmail}`
  ];
  
  const maxLineLength = Math.max(...lines.map(l => l.length));
  const width = Math.max(maxLineLength + 6, 40);
  const title = ' COMPLETED ';
  const titleLeftPad = Math.floor((width - 2 - title.length) / 2);
  const titleRightPad = width - 2 - title.length - titleLeftPad;
  
  console.log('\n');
  console.log(chalk.green('╔' + '═'.repeat(width - 2) + '╗'));
  console.log(chalk.green('║') + ' '.repeat(titleLeftPad) + chalk.bold.white(title) + ' '.repeat(titleRightPad) + chalk.green('║'));
  console.log(chalk.green('╠' + '═'.repeat(width - 2) + '╣'));
  
  lines.forEach(line => {
    const paddedLine = '  ' + line + ' '.repeat(width - 4 - line.length);
    console.log(chalk.green('║') + chalk.white(paddedLine) + chalk.green('║'));
  });
  
  console.log(chalk.green('╚' + '═'.repeat(width - 2) + '╝'));
  console.log('\n');
}

/**
 * Display saved config info
 */
export function displaySavedConfig(config) {
  const lines = [
    ` Repository: ${config.repoPath}`,
    ` Email: ${config.authorEmail}`,
    ` Branch: ${config.branch}`,
    ` Last Run: ${config.lastRunDate || 'Never'}`
  ];
  
  const title = ' Previous Configuration Found ';
  const maxLineLength = Math.max(...lines.map(l => l.length), title.length);
  const width = maxLineLength + 4;
  const titleLeftPad = Math.floor((width - 2 - title.length) / 2);
  const titleRightPad = width - 2 - title.length - titleLeftPad;
  
  console.log(chalk.cyan('\n┌' + '─'.repeat(width - 2) + '┐'));
  console.log(chalk.cyan('│') + ' '.repeat(titleLeftPad) + chalk.bold.white(title) + ' '.repeat(titleRightPad) + chalk.cyan('│'));
  console.log(chalk.cyan('├' + '─'.repeat(width - 2) + '┤'));
  
  lines.forEach(line => {
    const paddedLine = line + ' '.repeat(width - 2 - line.length);
    console.log(chalk.cyan('│') + chalk.gray(paddedLine) + chalk.cyan('│'));
  });
  
  console.log(chalk.cyan('└' + '─'.repeat(width - 2) + '┘'));
}
