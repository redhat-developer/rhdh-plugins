module.exports = {
  extends: [require.resolve('@backstage/cli/config/eslint')],
  settings: {
    // Repo-root scripts are linted by the pre-commit hook, which does not
    // install Jest. Pin the version the jest plugin would otherwise detect.
    jest: {
      version: 30,
    },
  },
  rules: {
    'no-console': 0,
    'no-restricted-imports': 0,
  },
};
