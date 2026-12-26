const express = require('express');
const { execSync } = require('child_process');

let cachedCommit = null;

function resolveCommitHash() {
  if (process.env.GIT_COMMIT && process.env.GIT_COMMIT.trim()) {
    return process.env.GIT_COMMIT.trim();
  }
  if (process.env.RENDER_GIT_COMMIT) {
    return process.env.RENDER_GIT_COMMIT.slice(0, 7);
  }
  if (process.env.VERCEL_GIT_COMMIT_SHA) {
    return process.env.VERCEL_GIT_COMMIT_SHA.slice(0, 7);
  }
  if (cachedCommit) return cachedCommit;
  try {
    cachedCommit = execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] })
      .toString()
      .trim();
    return cachedCommit;
  } catch {
    cachedCommit = 'local-dev';
    return cachedCommit;
  }
}

function createHealthRouter() {
  const router = express.Router();

  // Mandatory GET /health endpoint matching Problem 2 specification
  router.get('/', (_req, res) => {
    res.json({
      roll_no: process.env.ROLL_NO || '2500321540062',
      problem: Number(process.env.PROBLEM_NUMBER || 2),
      commit: resolveCommitHash(),
    });
  });

  return router;
}

module.exports = { createHealthRouter };
