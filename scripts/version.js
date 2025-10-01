#!/usr/bin/env node

const fs = require('node:fs');
const path = require('node:path');
const { execSync } = require('node:child_process');

// Read package.json
const packageJsonPath = path.join(__dirname, '../package.json');
const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));

// Get command line argument
const action = process.argv[2];

// Files to update with version number
const versionFiles = [
  'src/renderer/components/Capture/CaptureScreen.tsx',
  'src/renderer/components/Settings/SettingsPanel.tsx',
  'src/renderer/components/Onboarding/OnboardingWizard.tsx',
];

function getCurrentVersion() {
  return packageJson.version;
}

function incrementVersion(version, type) {
  const parts = version.split('.').map(Number);

  switch (type) {
    case 'major':
      parts[0]++;
      parts[1] = 0;
      parts[2] = 0;
      break;
    case 'minor':
      parts[1]++;
      parts[2] = 0;
      break;
    case 'patch':
      parts[2]++;
      break;
    default:
      throw new Error('Invalid version type. Use: major, minor, or patch');
  }

  return parts.join('.');
}

function updatePackageJson(newVersion) {
  packageJson.version = newVersion;
  fs.writeFileSync(
    packageJsonPath,
    `${JSON.stringify(packageJson, null, 2)}\n`,
  );
}

function updateVersionInFiles(newVersion) {
  const versionRegex = /v\d+\.\d+\.\d+/g;
  const newVersionString = `v${newVersion}`;

  versionFiles.forEach((file) => {
    const filePath = path.join(__dirname, '..', file);
    try {
      const content = fs.readFileSync(filePath, 'utf8');
      const updatedContent = content.replace(versionRegex, newVersionString);
      fs.writeFileSync(filePath, updatedContent);
      console.log(`   ✅ Updated ${file}`);
    } catch (error) {
      console.warn(`   ⚠️  Could not update ${file}: ${error.message}`);
    }
  });
}

function getGitInfo() {
  try {
    const commitHash = execSync('git rev-parse HEAD', { encoding: 'utf8' })
      .trim()
      .slice(0, 7);
    const branch = execSync('git branch --show-current', {
      encoding: 'utf8',
    }).trim();
    const isDirty =
      execSync('git status --porcelain', { encoding: 'utf8' }).trim() !== '';

    return {
      commitHash,
      branch,
      isDirty,
    };
  } catch (error) {
    return {
      commitHash: 'unknown',
      branch: 'unknown',
      isDirty: false,
    };
  }
}

function showVersionInfo() {
  const version = getCurrentVersion();
  const gitInfo = getGitInfo();

  console.log('🍋 LemonChat Capture Helper - Version Information');
  console.log('─'.repeat(50));
  console.log(`Current Version: v${version}`);
  console.log(`Git Commit:      ${gitInfo.commitHash}`);
  console.log(`Git Branch:      ${gitInfo.branch}`);
  console.log(`Working Dir:     ${gitInfo.isDirty ? 'Modified' : 'Clean'}`);
  console.log(`Environment:     ${process.env.NODE_ENV || 'development'}`);
  console.log(`Build Date:      ${new Date().toISOString()}`);
  console.log('─'.repeat(50));
}

function bumpVersion(type) {
  const currentVersion = getCurrentVersion();
  const newVersion = incrementVersion(currentVersion, type);

  console.log(`\n🚀 Bumping version from v${currentVersion} to v${newVersion}\n`);

  // Update package.json
  updatePackageJson(newVersion);
  console.log('   ✅ Updated package.json');

  // Update version in UI files
  updateVersionInFiles(newVersion);

  try {
    // Stage all version changes
    execSync(`git add package.json ${versionFiles.join(' ')}`, { stdio: 'inherit' });
    console.log('\n   ✅ Staged version changes');

    // Create a commit with the version
    const commitMessage = `chore: bump version to v${newVersion}`;
    execSync(`git commit -m "${commitMessage}"`, { stdio: 'inherit' });
    console.log('   ✅ Created version commit');

    // Create a git tag
    execSync(`git tag v${newVersion}`, { stdio: 'inherit' });
    console.log(`   ✅ Created git tag v${newVersion}`);

    console.log('\n🎉 Version bump complete!');
    console.log('\n   Next steps:');
    console.log('   - Review changes: git log --oneline -1');
    console.log('   - Build app: npm run build');
    console.log('   - Package app: npm run package');
    console.log('   - Push to remote: git push && git push --tags');
  } catch (error) {
    console.error('\n❌ Git operations failed:', error.message);
    // Revert the package.json change
    updatePackageJson(currentVersion);
    updateVersionInFiles(currentVersion);
    console.log('🔄 Reverted version changes');
  }
}

// Main logic
switch (action) {
  case 'info':
  case undefined:
    showVersionInfo();
    break;

  case 'patch':
  case 'minor':
  case 'major':
    bumpVersion(action);
    break;

  case 'help':
    console.log('📖 Version Script Usage');
    console.log('─'.repeat(50));
    console.log('npm run version              Show current version info');
    console.log('npm run version:patch        Bump patch version (x.x.X)');
    console.log('npm run version:minor        Bump minor version (x.X.0)');
    console.log('npm run version:major        Bump major version (X.0.0)');
    console.log('npm run version help         Show this help');
    console.log('\nVersion files updated:');
    versionFiles.forEach(file => console.log(`  - ${file}`));
    break;

  default:
    console.error(`❌ Unknown action: ${action}`);
    console.log('Use "npm run version help" for usage information');
    process.exit(1);
}


