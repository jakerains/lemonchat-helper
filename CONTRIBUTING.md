# Contributing to LemonChat Capture Helper

Thank you for your interest in contributing! This document provides guidelines and instructions for contributing to the project.

## 🚀 Getting Started

### Prerequisites
- Node.js 20+ (with npm/pnpm)
- Git
- Code editor (VS Code recommended)
- Operating System:
  - macOS 12+ for testing macOS builds
  - Windows 10+ for testing Windows builds
  - Linux (Ubuntu/Fedora) for testing Linux builds

### Setup Development Environment

```bash
# Clone the repository
git clone https://github.com/jakerains/lemonchat-capture-helper.git
cd lemonchat-capture-helper

# Install dependencies
pnpm install

# Copy environment template
cp .env.example .env

# Start development server
pnpm dev
```

## 📝 Development Workflow

### Branch Strategy
- `main` - Production-ready code
- `develop` - Integration branch for features
- `feature/*` - New features
- `fix/*` - Bug fixes
- `docs/*` - Documentation updates

### Commit Convention

We use [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<scope>): <subject>

<body>

<footer>
```

**Types:**
- `feat`: New feature
- `fix`: Bug fix
- `docs`: Documentation changes
- `style`: Code style changes (formatting, etc.)
- `refactor`: Code refactoring
- `test`: Adding or updating tests
- `chore`: Maintenance tasks

**Examples:**
```bash
git commit -m "feat(auth): implement OAuth/PKCE flow"
git commit -m "fix(capture): resolve macOS system audio permission issue"
git commit -m "docs(api): add endpoint documentation for /ingest"
```

## 🧪 Testing

### Unit Tests
```bash
pnpm test:unit
```

### Integration Tests
```bash
pnpm test:integration
```

### End-to-End Tests
```bash
pnpm test:e2e
```

### Manual Testing Checklist
- [ ] OAuth flow works on all platforms
- [ ] Mic capture works with proper permissions
- [ ] System audio capture works (platform-specific)
- [ ] Transcription produces accurate results
- [ ] Upload succeeds with proper error handling
- [ ] Offline queue retries correctly
- [ ] UI is responsive and accessible

## 📋 Pull Request Process

1. **Create a feature branch**
   ```bash
   git checkout -b feature/your-feature-name
   ```

2. **Make your changes**
   - Write clean, readable code
   - Follow existing code style
   - Add tests for new features
   - Update documentation

3. **Test your changes**
   ```bash
   pnpm lint
   pnpm type-check
   pnpm test
   ```

4. **Commit with conventional format**
   ```bash
   git commit -m "feat(scope): description"
   ```

5. **Push to your fork**
   ```bash
   git push origin feature/your-feature-name
   ```

6. **Create Pull Request**
   - Fill out the PR template
   - Link related issues
   - Add screenshots for UI changes
   - Request review from maintainers

### PR Review Criteria
- [ ] Code follows project style guide
- [ ] Tests pass and coverage is maintained
- [ ] Documentation is updated
- [ ] Commit messages follow convention
- [ ] No merge conflicts
- [ ] Changes are focused and scoped

## 🎨 Code Style

### TypeScript
- Use strict TypeScript
- Prefer interfaces over types for objects
- Use `const` over `let` when possible
- Avoid `any` - use proper typing

### React
- Use functional components with hooks
- Extract complex logic into custom hooks
- Keep components small and focused
- Use meaningful component names

### Formatting
```bash
# Auto-format with ESLint
pnpm lint --fix
```

## 🐛 Bug Reports

### Before Submitting
- Search existing issues
- Check if it's already fixed in `develop`
- Reproduce on latest version

### Bug Report Template
```markdown
**Description**
Clear description of the bug.

**Steps to Reproduce**
1. Go to '...'
2. Click on '...'
3. See error

**Expected Behavior**
What should happen.

**Actual Behavior**
What actually happens.

**Environment**
- OS: [e.g., macOS 14.6]
- App Version: [e.g., 0.1.0]
- Node Version: [e.g., 20.11.0]

**Screenshots**
If applicable.

**Logs**
Relevant error logs.
```

## 💡 Feature Requests

### Feature Request Template
```markdown
**Problem**
What problem does this solve?

**Proposed Solution**
How should this work?

**Alternatives Considered**
Other approaches you've thought about.

**Additional Context**
Any other relevant information.
```

## 📚 Documentation

### Documentation Standards
- Clear, concise language
- Code examples for complex features
- Screenshots for UI components
- Keep documentation up-to-date

### Documentation Types
- **README.md** - Project overview and setup
- **ARCHITECTURE.md** - Technical architecture
- **API.md** - API specifications
- **CHANGELOG.md** - Version history
- Inline code comments for complex logic

## 🔒 Security

### Reporting Security Issues
**DO NOT** open public issues for security vulnerabilities.

Email: security@lemonchat.com

Include:
- Description of the vulnerability
- Steps to reproduce
- Potential impact
- Suggested fix (if any)

## 📄 License

By contributing, you agree that your contributions will be licensed under the MIT License.

## 🙏 Recognition

Contributors will be recognized in:
- CHANGELOG.md for each release
- GitHub contributors page
- Special thanks in release notes

## ❓ Questions?

- **Discussions:** [GitHub Discussions](https://github.com/jakerains/lemonchat-capture-helper/discussions)
- **Discord:** [LemonChat Community](https://discord.gg/lemonchat)
- **Email:** dev@lemonchat.com

---

**Thank you for contributing to LemonChat Capture Helper!** 🍋

