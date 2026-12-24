import assert from "node:assert/strict";
import test from "node:test";

async function withEnv(overrides, callback) {
  const previous = Object.fromEntries(
    Object.keys(overrides).map((key) => [key, process.env[key]]),
  );

  for (const [key, value] of Object.entries(overrides)) {
    if (value === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = value;
    }
  }

  try {
    return await callback();
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  }
}

async function loadConfig(caseName) {
  const { default: config } = await import(`../next.config.ts?case=${caseName}`);
  return config;
}

test("next.config rewrites API v1 and auth paths to API_UPSTREAM_URL in production", async () => {
  await withEnv(
    {
      NODE_ENV: "production",
      API_UPSTREAM_URL: "https://api.example.com/",
    },
    async () => {
      const config = await loadConfig("production-configured");

      assert.equal(typeof config.rewrites, "function");
      const rewrites = await config.rewrites();

      assert.deepEqual(rewrites, [
        {
          source: "/api/v1/:path*",
          destination: "https://api.example.com/api/v1/:path*",
        },
        {
          source: "/api/auth/:path*",
          destination: "https://api.example.com/api/auth/:path*",
        },
      ]);
    },
  );
});

test("next.config falls back to localhost:5000 outside production when API_UPSTREAM_URL is missing", async () => {
  await withEnv(
    {
      NODE_ENV: "development",
      API_UPSTREAM_URL: undefined,
    },
    async () => {
      const config = await loadConfig("local-fallback");
      const rewrites = await config.rewrites();

      assert.deepEqual(rewrites, [
        {
          source: "/api/v1/:path*",
          destination: "http://localhost:5000/api/v1/:path*",
        },
        {
          source: "/api/auth/:path*",
          destination: "http://localhost:5000/api/auth/:path*",
        },
      ]);
    },
  );
});

test("next.config fails clearly when API_UPSTREAM_URL is missing in production", async () => {
  await withEnv(
    {
      NODE_ENV: "production",
      API_UPSTREAM_URL: undefined,
    },
    async () => {
      await assert.rejects(
        () => loadConfig("production-missing"),
        (error) => {
          assert.match(error.message, /API_UPSTREAM_URL is required for production builds/);
          assert.match(error.message, /https:\/\/api\.example\.com/);
          assert.match(error.message, /NEXT_PUBLIC_/);
          return true;
        },
      );
    },
  );
});
