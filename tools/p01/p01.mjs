import { randomBytes, randomUUID } from "node:crypto";
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync, chmodSync, openSync, closeSync } from "node:fs";
import https from "node:https";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";

const toolDirectory = path.dirname(fileURLToPath(import.meta.url));
const platformRoot = path.resolve(toolDirectory, "../..");
const workspaceRoot = path.resolve(platformRoot, "../..");
const businessRoot = path.join(workspaceRoot, "repos", "SmartCoreBusiness");
const growthRoot = path.join(workspaceRoot, "repos", "SmartCoreGrowth");
const capabilityRoot = path.join(workspaceRoot, "repos", "SmartCoreBusinessCapability");
const identityRoot = path.join(workspaceRoot, "repos", "SmartCoreIdentity");
const arazRoot = path.join(workspaceRoot, "repos", "arazgoldgalery");
const faghihRoot = path.join(workspaceRoot, "repos", "faghihyar");
const identityProject = path.join(identityRoot, "src", "SmartCore.Identity.Api", "SmartCore.Identity.Api.csproj");
const identityBffHostProject = path.join(identityRoot, "src", "SmartCore.Identity.Bff.Host", "SmartCore.Identity.Bff.Host.csproj");
const identityBffHostDll = path.join(identityRoot, "src", "SmartCore.Identity.Bff.Host", "bin", "Debug", "net10.0", "SmartCore.Identity.Bff.Host.dll");
const identityTestProject = path.join(identityRoot, "tests", "SmartCore.Identity.Tests", "SmartCore.Identity.Tests.csproj");
const identityDll = path.join(identityRoot, "src", "SmartCore.Identity.Api", "bin", "Debug", "net10.0", "SmartCore.Identity.Api.dll");
const identityWebRoot = path.join(identityRoot, "web", "identity");
const identityWebE2eRoot = path.join(identityWebRoot, "e2e");
const localRoot = path.join(process.env.LOCALAPPDATA ?? process.env.HOME, "SmartCorePlatform", "P01");
const dataDirectory = path.join(localRoot, "postgres-data");
const credentialsPath = path.join(localRoot, "credentials.env");
const servicesPath = path.join(localRoot, "services.json");
const localConfigPath = path.join(toolDirectory, ".env.local");
const localConfig = existsSync(localConfigPath) ? parseEnv(readFileSync(localConfigPath, "utf8")) : {};
const storedConfig = existsSync(credentialsPath) ? parseEnv(readFileSync(credentialsPath, "utf8")) : {};
const port = Number(process.env.P01_POSTGRES_PORT ?? localConfig.P01_POSTGRES_PORT
  ?? storedConfig.P01_POSTGRES_PORT ?? "55432");
const postgresBin = process.env.P01_POSTGRES_BIN ?? localConfig.P01_POSTGRES_BIN
  ?? storedConfig.P01_POSTGRES_BIN ?? findPostgresBin();
const command = process.argv[2] ?? "doctor";
// PostgreSQL, .NET and Python binaries are platform-suffixed; the launcher keeps one suffix.
const executableSuffix = process.platform === "win32" ? ".exe" : "";
function postgresExecutable(name) {
  return path.join(postgresBin, `${name}${executableSuffix}`);
}

function parseEnv(text) {
  const values = {};
  for (const line of text.split(/\r?\n/)) {
    const match = /^\s*([^#=\s]+)\s*=\s*(.*?)\s*$/.exec(line);
    if (match) values[match[1]] = match[2];
  }
  return values;
}

function runOpenSsl(args, input) {
  const openssl = path.join(findOpenSslBin(), process.platform === "win32" ? "openssl.exe" : "openssl");
  const executable = existsSync(openssl) ? openssl : process.platform === "win32" ? "openssl.exe" : "openssl";
  const result = spawnSync(executable, args, {
    encoding: "utf8",
    input,
    stdio: input === undefined ? "ignore" : ["pipe", "ignore", "ignore"],
    windowsHide: true,
  });
  if (result.error || result.status !== 0) {
    throw new Error(`OpenSSL local certificate setup failed (${result.error?.code ?? "command"}).`);
  }
}

function ensureBffLocalMaterial(state) {
  const directory = path.join(localRoot, "bff");
  const ring = path.join(directory, "key-ring");
  const key = path.join(directory, "localhost.key");
  const certificate = path.join(directory, "localhost.crt");
  const wrapping = path.join(directory, "data-protection.pfx");
  const faghihKey = path.join(directory, "faghih-loopback.key");
  const faghihCertificate = path.join(directory, "faghih-loopback.crt");
  const faghihRing = path.join(directory, "faghih-key-ring");
  mkdirSync(directory, { recursive: true });
  restrictDirectoryAccess(directory);
  mkdirSync(ring, { recursive: true });
  restrictDirectoryAccess(ring);
  mkdirSync(faghihRing, { recursive: true });
  restrictDirectoryAccess(faghihRing);
  const files = [key, certificate, wrapping];
  if (files.some(existsSync) && !files.every(existsSync)) {
    throw new Error("P01 local BFF TLS material is incomplete; refusing to replace existing files.");
  }
  if (!files.every(existsSync)) {
    runOpenSsl([
      "req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "365",
      "-subj", "/CN=localhost", "-addext", "subjectAltName=DNS:localhost,IP:127.0.0.1",
      "-keyout", key, "-out", certificate,
    ]);
    runOpenSsl([
      "pkcs12", "-export", "-out", wrapping, "-inkey", key, "-in", certificate, "-passout", "stdin",
    ], `${secret(state, "P01_BFF_DATA_PROTECTION_PASSWORD")}\n`);
  }
  if (existsSync(faghihKey) !== existsSync(faghihCertificate)) {
    throw new Error("P01 Faghih TLS material is incomplete; refusing to replace existing files.");
  }
  if (!existsSync(faghihKey)) {
    runOpenSsl([
      "req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "365",
      "-subj", "/CN=127.0.0.2", "-addext", "subjectAltName=IP:127.0.0.2",
      "-keyout", faghihKey, "-out", faghihCertificate,
    ]);
  }
  if (process.platform !== "win32") {
    chmodSync(key, 0o600);
    chmodSync(faghihKey, 0o600);
    chmodSync(wrapping, 0o600);
    chmodSync(directory, 0o700);
  }
  return { directory, ring, key, certificate, wrapping, faghihKey, faghihCertificate, faghihRing };
}

function findPostgresBin() {
  const candidates = [
    process.env.P01_POSTGRES_BIN,
    localConfig.P01_POSTGRES_BIN,
    "/usr/lib/postgresql/18/bin",
    "/usr/local/pgsql/18/bin",
    "/usr/local/pgsql/bin",
    "/usr/pgsql-18/bin",
    "/opt/homebrew/opt/postgresql@18/bin",
    "/usr/local/opt/postgresql@18/bin",
    "C:\\Program Files\\PostgreSQL\\18\\bin",
    "D:\\Program Files\\PostgreSQL\\18\\bin",
  ].filter(Boolean);
  const suffix = process.platform === "win32" ? ".exe" : "";
  return candidates.find((candidate) => existsSync(path.join(candidate, `initdb${suffix}`))) ?? "";
}

function findOpenSslBin() {
  const candidates = [
    process.env.P01_OPENSSL_BIN,
    localConfig.P01_OPENSSL_BIN,
    "/usr/bin",
    "/usr/local/bin",
    "/opt/homebrew/bin",
    path.join(process.env.ProgramFiles ?? "C:\\Program Files", "Git", "usr", "bin"),
    "C:\\Program Files (x86)\\Git\\usr\\bin",
    "D:\\Program Files\\Git\\usr\\bin",
  ].filter(Boolean);
  const suffix = process.platform === "win32" ? ".exe" : "";
  return candidates.find((candidate) => existsSync(path.join(candidate, `openssl${suffix}`))) ?? "";
}

function findBrowser() {
  const candidates = [
    process.env.SMARTCORE_BROWSER_EXECUTABLE,
    path.join(process.env.ProgramFiles ?? "C:\\Program Files", "Google", "Chrome", "Application", "chrome.exe"),
    path.join(process.env["ProgramFiles(x86)"] ?? "C:\\Program Files (x86)", "Microsoft", "Edge", "Application", "msedge.exe"),
    path.join(process.env.LOCALAPPDATA ?? "", "Google", "Chrome", "Application", "chrome.exe"),
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/microsoft-edge",
    "/snap/bin/chromium",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ].filter(Boolean);
  return candidates.find((candidate) => existsSync(candidate)) ?? "";
}

function exec(file, args, options = {}) {
  const result = spawnSync(file, args, {
    cwd: options.cwd,
    env: options.env ?? process.env,
    encoding: "utf8",
    input: options.input,
    stdio: options.capture ? ["ignore", "pipe", "pipe"] : options.quiet ? "ignore"
      : [options.input === undefined ? "ignore" : "pipe", "inherit", "inherit"],
  });
  if (result.error) {
    throw new Error(`${options.label ?? path.basename(file)} could not start (${result.error.code}; working directory available: ${!options.cwd || existsSync(options.cwd)}).`);
  }
  if (result.status !== 0) {
    throw new Error(`${options.label ?? path.basename(file)} failed (exit ${result.status ?? "unknown"}).`);
  }
  if (options.capture && result.stdout) process.stdout.write(result.stdout);
  return result.stdout?.trim() ?? "";
}

function loadCredentials() {
  if (!existsSync(credentialsPath)) {
    throw new Error("P01 local database is not initialized; run `node tools/p01/p01.mjs db-init`.");
  }
  const state = parseEnv(readFileSync(credentialsPath, "utf8"));
  let changed = false;
  for (const key of [
    "P01_CAPABILITY_MIGRATION_PASSWORD",
    "P01_CAPABILITY_RUNTIME_PASSWORD",
    "P01_COMMERCE_MIGRATION_PASSWORD",
    "P01_COMMERCE_RUNTIME_PASSWORD",
    "P01_INVENTORY_MIGRATION_PASSWORD",
    "P01_INVENTORY_RUNTIME_PASSWORD",
    "P01_INVENTORY_BFF_SERVICE_KEY",
    "P01_INVENTORY_CATALOG_SERVICE_KEY",
    "P01_BUSINESS_INVENTORY_SERVICE_KEY",
    "P01_COMMERCE_BFF_SERVICE_KEY",
    "P01_BUSINESS_COMMERCE_CATALOG_SERVICE_KEY",
    "P01_GROWTH_MIGRATION_PASSWORD",
    "P01_GROWTH_RUNTIME_PASSWORD",
    "P01_OWNER_PROVISIONER_PASSWORD",
    "P01_IDENTITY_OWNER_PROVISIONING_KEY",
    "P01_IDENTITY_INVITATION_PROOF_SERVICE_KEY",
    "P01_IDENTITY_MIGRATION_PASSWORD",
    "P01_BFF_SESSION_MAC_KEY",
    "P01_BFF_SESSION_MATERIAL_KEY",
    "P01_FAGHIH_BFF_SESSION_MAC_KEY",
    "P01_FAGHIH_BFF_SESSION_MATERIAL_KEY",
    "P01_BFF_DATA_PROTECTION_PASSWORD",
    "P01_BFF_TLS_PASSWORD",
  ]) {
    if (!state[key]) {
      state[key] = newSecret();
      changed = true;
    }
  }
  if (changed) {
    writeFileSync(credentialsPath, Object.entries(state).map(([key, value]) => `${key}=${value}`).join("\n") + "\n");
    restrictFileAccess(credentialsPath);
  }
  return state;
}

function secret(state, key) {
  if (!state[key]) throw new Error(`Missing local P01 credential ${key}.`);
  return state[key];
}

function base64UrlSecret(state, key) {
  return secret(state, key).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function databaseUrl(user, password, database) {
  return `postgresql://${encodeURIComponent(user)}:${encodeURIComponent(password)}@127.0.0.1:${port}/${database}`;
}

function runNodeScript(script, environment, input) {
  exec(process.execPath, [path.join("scripts", script)], {
    cwd: businessRoot,
    env: { ...process.env, ...environment },
    input,
    label: script,
  });
}

function runBusinessFixture(input) {
  exec(process.execPath, [path.join(businessRoot, "tests", "businessAccountFixture.js")], {
    cwd: businessRoot,
    input: JSON.stringify(input),
    label: "SmartCoreBusiness disposable fixture cleanup",
  });
}

function businessAdminUrl(state, database) {
  return databaseUrl("p01_admin", secret(state, "P01_ADMIN_PASSWORD"), database);
}

function migrationUrl(state, database) {
  return databaseUrl("smartcore_business_migrator", secret(state, "P01_MIGRATION_PASSWORD"), database);
}

function runtimeUrl(state, database) {
  return databaseUrl("smartcore_business_runtime_login", secret(state, "P01_RUNTIME_PASSWORD"), database);
}

function capabilityMigrationUrl(state, database) {
  return databaseUrl("smartcore_capability_migrator",
    secret(state, "P01_CAPABILITY_MIGRATION_PASSWORD"), database);
}

function capabilityRuntimeUrl(state, database) {
  return databaseUrl("smartcore_capability_runtime_login",
    secret(state, "P01_CAPABILITY_RUNTIME_PASSWORD"), database);
}

function commerceMigrationUrl(state, database) {
  return databaseUrl("smartcore_commerce_migrator", secret(state, "P01_COMMERCE_MIGRATION_PASSWORD"), database);
}

function commerceRuntimeUrl(state, database) {
  return databaseUrl("smartcore_commerce_runtime_login", secret(state, "P01_COMMERCE_RUNTIME_PASSWORD"), database);
}

function inventoryMigrationUrl(state, database) {
  return databaseUrl("smartcore_inventory_migrator", secret(state, "P01_INVENTORY_MIGRATION_PASSWORD"), database);
}

function inventoryRuntimeUrl(state, database) {
  return databaseUrl("smartcore_inventory_runtime_login", secret(state, "P01_INVENTORY_RUNTIME_PASSWORD"), database);
}

function identityConnection(state) {
  return identityConnectionFor(state, "smartcore_identity_dev");
}

function identityConnectionFor(state, database) {
  return `Host=127.0.0.1;Port=${port};Database=${database};Username=smartcore_identity_runtime;Password=${secret(state, "P01_IDENTITY_PASSWORD")};Pooling=true`;
}

function identityMigrationConnectionFor(state, database) {
  return `Host=127.0.0.1;Port=${port};Database=${database};Username=smartcore_identity_migrator;Password=${secret(state, "P01_IDENTITY_MIGRATION_PASSWORD")};Pooling=true`;
}

function identityDatabaseUrl(state, database) {
  return databaseUrl("smartcore_identity_runtime", secret(state, "P01_IDENTITY_PASSWORD"), database);
}

function identityMigrationDatabaseUrl(state, database) {
  return databaseUrl("smartcore_identity_migrator", secret(state, "P01_IDENTITY_MIGRATION_PASSWORD"), database);
}

function runBusinessMigration(state, database) {
  runNodeScript("migrate.js", {
    BUSINESS_MIGRATION_DATABASE_URL: migrationUrl(state, database),
  });
}

function runCapabilityScript(script, environment = {}) {
  exec(process.execPath, [path.join("scripts", script)], {
    cwd: capabilityRoot,
    env: { ...process.env, ...environment },
    label: `SmartCoreBusinessCapability ${script}`,
  });
}

function installCapabilityDependencies() {
  exec(process.execPath, [npmCli(), "ci"], {
    cwd: capabilityRoot,
    label: "SmartCoreBusinessCapability npm ci",
  });
}

function provisionLegalServices(state, database) {
  runCapabilityScript("provisionLocalPostgres.js", {
    SMARTCORE_CAPABILITY_ADMIN_DATABASE_URL: businessAdminUrl(state, database),
    SMARTCORE_CAPABILITY_MIGRATION_PASSWORD: secret(state, "P01_CAPABILITY_MIGRATION_PASSWORD"),
    SMARTCORE_CAPABILITY_RUNTIME_PASSWORD: secret(state, "P01_CAPABILITY_RUNTIME_PASSWORD"),
  });
}

function runLegalServicesMigration(state, database) {
  runCapabilityScript("migrateLegalServices.js", {
    LEGAL_SERVICES_MIGRATION_DATABASE_URL: capabilityMigrationUrl(state, database),
  });
}

function runCommerceCapabilityScript(script, environment = {}) {
  exec(process.execPath, [path.join(capabilityRoot, "scripts", script)], {
    cwd: capabilityRoot,
    env: { ...process.env, ...environment },
    label: `SmartCoreBusinessCapability ${script}`,
  });
}

function provisionCommerceDatabases(state) {
  runCommerceCapabilityScript("provisionLocalCommercePostgres.js", {
    COMMERCE_ADMIN_DATABASE_URL: businessAdminUrl(state, "postgres"),
    COMMERCE_MIGRATION_PASSWORD: secret(state, "P01_COMMERCE_MIGRATION_PASSWORD"),
    COMMERCE_RUNTIME_PASSWORD: secret(state, "P01_COMMERCE_RUNTIME_PASSWORD"),
  });
}

function runCommerceMigration(state, database) {
  runCommerceCapabilityScript("migrateCommerceInventoryCatalog.js", {
    COMMERCE_MIGRATION_DATABASE_URL: commerceMigrationUrl(state, database),
  });
}

function runInventoryScript(script, environment = {}) {
  exec(process.execPath, [path.join("scripts", script)], {
    cwd: path.join(workspaceRoot, "repos", "SmartCoreInventory"),
    env: { ...process.env, ...environment },
    label: `SmartCoreInventory ${script}`,
  });
}

function provisionInventoryDatabases(state) {
  runInventoryScript("provisionLocalPostgres.js", {
    INVENTORY_ADMIN_DATABASE_URL: businessAdminUrl(state, "postgres"),
    INVENTORY_MIGRATION_PASSWORD: secret(state, "P01_INVENTORY_MIGRATION_PASSWORD"),
    INVENTORY_RUNTIME_PASSWORD: secret(state, "P01_INVENTORY_RUNTIME_PASSWORD"),
  });
}

function runInventoryMigration(state, database) {
  runInventoryScript("migrate.js", {
    INVENTORY_MIGRATOR_DATABASE_URL: inventoryMigrationUrl(state, database),
  });
}

function installInventoryDependencies() {
  exec(process.execPath, [npmCli(), "ci"], {
    cwd: path.join(workspaceRoot, "repos", "SmartCoreInventory"),
    label: "SmartCoreInventory npm ci",
  });
}

function provisionDatabases(state) {
  runNodeScript("provisionLocalPostgres.js", {
    SMARTCORE_ADMIN_DATABASE_URL: businessAdminUrl(state, "postgres"),
    SMARTCORE_MIGRATION_PASSWORD: secret(state, "P01_MIGRATION_PASSWORD"),
    SMARTCORE_RUNTIME_PASSWORD: secret(state, "P01_RUNTIME_PASSWORD"),
    SMARTCORE_OWNER_PROVISIONER_PASSWORD: secret(state, "P01_OWNER_PROVISIONER_PASSWORD"),
    SMARTCORE_IDENTITY_PASSWORD: secret(state, "P01_IDENTITY_PASSWORD"),
    SMARTCORE_IDENTITY_MIGRATION_PASSWORD: secret(state, "P01_IDENTITY_MIGRATION_PASSWORD"),
  });
}

function growthMigrationUrl(state, database) {
  return databaseUrl("smartcore_growth_migrator", secret(state, "P01_GROWTH_MIGRATION_PASSWORD"), database);
}

function growthRuntimeUrl(state, database) {
  return databaseUrl("smartcore_growth_runtime_login", secret(state, "P01_GROWTH_RUNTIME_PASSWORD"), database);
}

function provisionGrowthDatabases(state) {
  exec(process.execPath, [npmCli(), "ci"], {
    cwd: growthRoot,
    label: "SmartCoreGrowth npm ci",
  });
  exec(process.execPath, [path.join(growthRoot, "scripts", "provisionLocalPostgres.js")], {
    cwd: growthRoot,
    env: {
      ...process.env,
      GROWTH_ADMIN_DATABASE_URL: businessAdminUrl(state, "postgres"),
      GROWTH_MIGRATION_PASSWORD: secret(state, "P01_GROWTH_MIGRATION_PASSWORD"),
      GROWTH_RUNTIME_PASSWORD: secret(state, "P01_GROWTH_RUNTIME_PASSWORD"),
    },
    label: "SmartCoreGrowth isolated PostgreSQL provisioning",
  });
}

function runGrowthMigration(state, database) {
  exec(process.execPath, [path.join(growthRoot, "scripts", "migrate.js")], {
    cwd: growthRoot,
    env: { ...process.env, GROWTH_MIGRATION_DATABASE_URL: growthMigrationUrl(state, database) },
    label: `SmartCoreGrowth migration (${database})`,
  });
}

function ownerProvisionerUrl(state, database) {
  return databaseUrl("smartcore_business_owner_provisioner_login",
    secret(state, "P01_OWNER_PROVISIONER_PASSWORD"), database);
}

function runPostgresBinary(name, args, options = {}) {
  if (!postgresBin) throw new Error("Set P01_POSTGRES_BIN to the PostgreSQL 18 bin directory in tools/p01/.env.local.");
  return exec(postgresExecutable(name), args, options);
}

function runAdminSql(state, statement, label) {
  runPostgresBinary("psql", [
    "-X", "-v", "ON_ERROR_STOP=1", "-h", "127.0.0.1", "-p", String(port),
    "-U", "p01_admin", "-d", "postgres", "-c", statement,
  ], {
    env: { ...process.env, PGPASSWORD: secret(state, "P01_ADMIN_PASSWORD"), PGCONNECT_TIMEOUT: "5" },
    label,
  });
}

function createTemporaryDatabase(state, purpose) {
  if (!["identity", "faghih_bff"].includes(purpose)) throw new Error("Unsupported temporary test database purpose.");
  const database = `smartcore_dual_${purpose}_${randomBytes(8).toString("hex")}`;
  runAdminSql(state, `CREATE DATABASE "${database}" OWNER smartcore_identity_migrator`, "Create isolated dual-frontend test database");
  return database;
}

function dropTemporaryDatabase(state, database) {
  if (!/^smartcore_dual_(identity|faghih_bff)_[a-f0-9]{16}$/.test(database)) {
    throw new Error("Refusing to remove a database not created by this dual-frontend test run.");
  }
  runAdminSql(state, `DROP DATABASE IF EXISTS "${database}" WITH (FORCE)`, "Remove isolated dual-frontend test database");
}

function recordedServicePids(services) {
  return [...new Set([
    services.identityPid,
    services.businessPid,
    services.ingressPid,
    ...(services.ingressPids ?? []).map((entry) => typeof entry === "number" ? entry : entry.pid),
    ...(services.bffPids ?? []),
    ...(services.frontendPids ?? []),
  ].filter((pid) => Number.isSafeInteger(pid) && pid > 0))];
}

function processIsRunning(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    if (error.code === "ESRCH") return false;
    if (error.code === "EPERM") return true;
    throw error;
  }
}

function archiveStaleServices() {
  if (!existsSync(servicesPath)) return;
  const services = JSON.parse(readFileSync(servicesPath, "utf8"));
  const active = recordedServicePids(services).filter(processIsRunning);
  if (active.length) {
    throw new Error("P01 service processes are already recorded; run status or stop before starting another frontend selection.");
  }
  const archive = `${servicesPath}.stale-${randomUUID()}`;
  renameSync(servicesPath, archive);
  console.log("Archived only a P01 services record whose recorded process IDs were all absent.");
}

function databaseIsRunning() {
  const result = spawnSync(postgresExecutable("pg_ctl"), ["status", "-D", dataDirectory], {
    encoding: "utf8",
    stdio: "ignore",
  });
  return result.status === 0;
}

async function startDatabase() {
  if (!existsSync(dataDirectory)) throw new Error("P01 PostgreSQL cluster is not initialized; run db-init.");
  if (databaseIsRunning()) return;
  runPostgresBinary("pg_ctl", [
    "start", "-D", dataDirectory, "-l", path.join(localRoot, "postgres.log"),
    "-o", `-h 127.0.0.1 -p ${port} -c listen_addresses=127.0.0.1`,
  ], { label: "P01 PostgreSQL start" });
  for (let attempt = 0; attempt < 30; attempt++) {
    const ready = spawnSync(postgresExecutable("pg_isready"), [
      "-h", "127.0.0.1", "-p", String(port), "-d", "postgres",
    ], { stdio: "ignore" });
    if (ready.status === 0) return;
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw new Error("P01 PostgreSQL did not become ready; inspect its local log.");
}

function stopDatabase() {
  if (!existsSync(dataDirectory) || !databaseIsRunning()) return;
  runPostgresBinary("pg_ctl", ["stop", "-D", dataDirectory, "-m", "fast"], {
    label: "P01 PostgreSQL stop",
  });
}

function restrictFileAccess(file) {
  if (process.platform === "win32") {
    const account = `${process.env.USERDOMAIN ?? ""}\\${process.env.USERNAME ?? ""}`;
    exec("icacls.exe", [file, "/inheritance:r", "/grant:r", `${account}:(F)`], {
      label: "Restrict P01 local credential file",
    });
  } else {
    chmodSync(file, 0o600);
  }
}

function restrictDirectoryAccess(directory) {
  if (process.platform === "win32") {
    const account = `${process.env.USERDOMAIN ?? ""}\\${process.env.USERNAME ?? ""}`;
    exec("icacls.exe", [directory, "/inheritance:r", "/grant:r", `${account}:(OI)(CI)(F)`], {
      label: "Restrict P01 local data directory",
    });
  } else {
    chmodSync(directory, 0o700);
  }
}

function saveCredentials(values) {
  mkdirSync(localRoot, { recursive: true });
  const content = Object.entries(values).map(([key, value]) => `${key}=${value}`).join("\n") + "\n";
  writeFileSync(credentialsPath, content, { encoding: "utf8", flag: "wx", mode: 0o600 });
  restrictFileAccess(credentialsPath);
}

function newSecret() {
  return randomBytes(32).toString("base64");
}

function connectionEnvironment(state) {
  const identity = {
    ASPNETCORE_ENVIRONMENT: "Development",
    ConnectionStrings__Identity: identityConnection(state),
    Identity__MacKey: secret(state, "P01_IDENTITY_MAC_KEY"),
    Identity__MaterialKey: secret(state, "P01_IDENTITY_MATERIAL_KEY"),
    Identity__AccessSigningKey: secret(state, "P01_IDENTITY_SIGNING_KEY"),
    Identity__BffClientKey: secret(state, "P01_IDENTITY_BFF_CLIENT_KEY"),
    Identity__RefreshReceiptKey: secret(state, "P01_IDENTITY_RECEIPT_KEY"),
    Identity__OwnerProvisioningEnabled: "true",
    Identity__OwnerProvisioningKey: secret(state, "P01_IDENTITY_OWNER_PROVISIONING_KEY"),
    Identity__AuthenticationEnabled: "true",
    Identity__InvitationContactProofEnabled: "true",
    Identity__InvitationProofServiceKey: secret(state, "P01_IDENTITY_INVITATION_PROOF_SERVICE_KEY")
      .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""),
  };
  return identity;
}

function protectedProcessEnvironment(values) {
  const allowed = [
    "PATH", "SYSTEMROOT", "WINDIR", "HOMEDRIVE", "HOMEPATH", "USERPROFILE",
    "LOCALAPPDATA", "APPDATA", "TEMP", "TMP", "DOTNET_ROOT",
    "HOME", "USER", "LOGNAME", "SHELL", "TMPDIR", "XDG_RUNTIME_DIR", "XDG_DATA_HOME",
    "ASPNETCORE_URLS", "DOTNET_CLI_HOME", "LANG", "LC_ALL",
  ];
  return Object.fromEntries([
    ...allowed.filter((key) => process.env[key]).map((key) => [key, process.env[key]]),
    ...Object.entries(values),
  ]);
}

function startProcess(file, args, cwd, name, environment) {
  const stdout = path.join(localRoot, `${name}.stdout.log`);
  const stderr = path.join(localRoot, `${name}.stderr.log`);
  const out = openSync(stdout, "a");
  const err = openSync(stderr, "a");
  try {
    const child = spawn(file, args, {
      cwd,
      env: protectedProcessEnvironment(environment),
      detached: true,
      stdio: ["ignore", out, err],
      windowsHide: true,
    });
    child.unref();
    return child;
  } finally {
    closeSync(out);
    closeSync(err);
  }
}

function assertHttpsHealthy(url, name, certificate) {
  return new Promise((resolve, reject) => {
    let attempts = 0;
    const check = () => {
      attempts++;
      const request = https.get(url, { ca: readFileSync(certificate), timeout: 2000 }, (response) => {
        response.resume();
        if (response.statusCode >= 200 && response.statusCode < 400) {
          console.log(`HEALTHY ${name} HTTP ${response.statusCode}`);
          resolve();
        } else if (attempts >= 30) {
          reject(new Error(`${name} did not pass its HTTPS loopback health check.`));
        } else {
          setTimeout(check, 1000);
        }
      });
      request.on("timeout", () => request.destroy(new Error("Local HTTPS health check timed out")));
      request.on("error", () => {
        if (attempts >= 30) reject(new Error(`${name} did not pass its HTTPS loopback health check.`));
        else setTimeout(check, 1000);
      });
    };
    check();
  });
}

async function assertPortsAvailable(endpoints) {
  for (const { host, port: number } of endpoints) {
    await new Promise((resolve, reject) => {
      const server = net.createServer();
      server.once("error", (error) => reject(new Error(`Required P01 loopback port ${number} is unavailable (${error.code}).`)));
      server.listen(number, host, () => server.close((error) => error ? reject(error) : resolve()));
    });
  }
}

async function assertHealthy(url, name) {
  for (let attempt = 0; attempt < 30; attempt++) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(2000) });
      if (response.ok) {
        console.log(`HEALTHY ${name} HTTP ${response.status}`);
        return;
      }
    } catch { }
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw new Error(`${name} did not pass its loopback health check; inspect protected local logs.`);
}

function runIdentityMigration(state, database = "smartcore_identity_dev") {
  const dotnet = resolveDotnet();
  exec(dotnet, ["run", "--no-launch-profile", "--project", identityProject, "--", "--migrate"], {
    cwd: identityRoot,
    env: {
      ...process.env,
      ...connectionEnvironment(state),
      ASPNETCORE_ENVIRONMENT: "Testing",
      ConnectionStrings__Identity: identityConnectionFor(state, database),
      ConnectionStrings__IdentityMigration: identityMigrationConnectionFor(state, database),
    },
    label: "SmartCoreIdentity Development migration",
  });
}

function runBffMigration(state, database = "smartcore_identity_dev") {
  exec(resolveDotnet(), ["run", "--no-launch-profile", "--project", identityBffHostProject, "--", "--migrate"], {
    cwd: identityRoot,
    env: {
      ...process.env,
      ASPNETCORE_ENVIRONMENT: "Testing",
      ConnectionStrings__Bff: identityConnectionFor(state, database),
      ConnectionStrings__BffMigration: identityMigrationConnectionFor(state, database),
    },
    label: "SmartCore Identity BFF migration",
  });
}
function resolveDotnet() {
  const configured = process.env.SMARTCORE_DOTNET;
  if (configured && existsSync(configured)) return configured;
  const executable = process.platform === "win32" ? "dotnet.exe" : "dotnet";
  const workspaceLocal = path.join(workspaceRoot, ".dotnet", executable);
  if (existsSync(workspaceLocal)) return workspaceLocal;
  const local = path.join(process.env.USERPROFILE ?? process.env.HOME, ".dotnet", executable);
  if (existsSync(local)) return local;
  return executable;
}

function currentOperatorId() {
  const command = process.platform === "win32"
    ? path.join(process.env.SYSTEMROOT ?? "C:\\Windows", "System32", "whoami.exe")
    : "whoami";
  const args = process.platform === "win32" ? ["/user", "/fo", "csv", "/nh"] : [];
  const result = spawnSync(command, args, { encoding: "utf8", windowsHide: true });
  if (result.error || result.status !== 0 || !result.stdout.trim()) {
    throw new Error("Unable to resolve the current operating-system user.");
  }
  if (process.platform !== "win32") return result.stdout.trim();
  const match = /\bS-\d+(?:-\d+)+\b/.exec(result.stdout);
  if (!match) throw new Error("Unable to resolve the current Windows user SID.");
  return match[0];
}

function npmCli() {
  // Node and npm ship in different relative locations depending on the platform and the
  // installer: Windows keeps node_modules/npm beside node.exe, while a standard Unix
  // install keeps npm under <prefix>/lib/node_modules/npm. Try the layouts that belong to
  // the running Node, plus any explicit override, and verify the entrypoint exists.
  const nodeDirectory = path.dirname(process.execPath);
  const candidates = [
    process.env.P01_NPM_CLI,
    process.env.npm_execpath,
    path.join(nodeDirectory, "node_modules", "npm", "bin", "npm-cli.js"),
    path.join(nodeDirectory, "..", "lib", "node_modules", "npm", "bin", "npm-cli.js"),
    path.join(nodeDirectory, "..", "..", "lib", "node_modules", "npm", "bin", "npm-cli.js"),
  ].filter(Boolean);
  const checked = [];
  for (const candidate of candidates) {
    const resolved = path.resolve(candidate);
    if (checked.includes(resolved)) continue;
    checked.push(resolved);
    if (existsSync(resolved)) return resolved;
  }
  throw new Error(`npm's JavaScript CLI entrypoint was not found beside Node.js. Checked: ${checked.join(", ")}`);
}

function prepare(state) {
  exec(process.execPath, [npmCli(), "ci"], {
    cwd: businessRoot,
    label: "SmartCoreBusiness npm ci",
  });
  const dotnet = resolveDotnet();
  exec(dotnet, ["restore", identityProject, "--locked-mode"], {
    cwd: identityRoot,
    label: "SmartCoreIdentity locked restore",
  });
  exec(dotnet, ["build", identityProject, "--no-restore"], {
    cwd: identityRoot,
    label: "SmartCoreIdentity Development build",
  });
  exec(dotnet, ["restore", identityBffHostProject], {
    cwd: identityRoot,
    label: "SmartCoreIdentity BFF restore",
  });
  exec(dotnet, ["build", identityBffHostProject, "--no-restore"], {
    cwd: identityRoot,
    label: "SmartCoreIdentity BFF Development build",
  });
  exec(dotnet, ["restore", identityTestProject], {
    cwd: identityRoot,
    label: "SmartCoreIdentity PostgreSQL test restore",
  });
  provisionDatabases(state);
  runBusinessMigration(state, "smartcore_business_dev");
  runBusinessMigration(state, "smartcore_business_test");
  installCapabilityDependencies();
  installInventoryDependencies();
  for (const database of ["smartcore_business_dev", "smartcore_business_test"]) {
    provisionLegalServices(state, database);
    runLegalServicesMigration(state, database);
  }
  provisionCommerceDatabases(state);
  for (const database of ["smartcore_commerce_dev", "smartcore_commerce_test"]) {
    runCommerceMigration(state, database);
  }
  provisionInventoryDatabases(state);
  for (const database of ["smartcore_inventory_dev", "smartcore_inventory_test"]) {
    runInventoryMigration(state, database);
  }
  runIdentityMigration(state);
  runBffMigration(state);
}

function pythonEnvironment() {
  const directory = path.join(localRoot, "identity-bff-venv");
  const python = process.platform === "win32"
    ? path.join(directory, "Scripts", "python.exe")
    : path.join(directory, "bin", "python");
  if (!existsSync(python)) {
    exec(process.env.PYTHON ?? (process.platform === "win32" ? "python" : "python3"), ["-m", "venv", directory], {
      label: "Create private Identity acceptance Python environment",
    });
  }
  exec(python, ["-m", "pip", "install", "--disable-pip-version-check", "-r", path.join(identityRoot, "requirements-dev.txt")], {
    cwd: identityRoot,
    label: "Restore pinned Identity acceptance Python dependencies",
  });
  return python;
}

function testPortOffset() {
  const value = process.env.SMARTCORE_E2E_PORT_OFFSET ?? "0";
  if (!/^[0-9]+$/.test(value) || Number(value) > 50000) {
    throw new Error("SMARTCORE_E2E_PORT_OFFSET must be an integer from 0 to 50000.");
  }
  return Number(value);
}

function testPort(name, fallback) {
  const value = process.env[name] ?? String(fallback);
  if (!/^[0-9]+$/.test(value) || Number(value) < 1024 || Number(value) > 65535) {
    throw new Error(`${name} must be a TCP port from 1024 to 65535.`);
  }
  return Number(value);
}

function prepareBffAcceptance(state, { recoveryEnabled = false } = {}) {
  const dotnet = resolveDotnet();
  const opensslBin = findOpenSslBin();
  const browser = findBrowser();
  const portOffset = testPortOffset();
  const identityPort = testPort("SMARTCORE_IDENTITY_E2E_PORT", 5157 + portOffset);
  const businessPort = testPort("SMARTCORE_BUSINESS_E2E_PORT", 5280 + portOffset);
  const inventoryPort = testPort("SMARTCORE_INVENTORY_E2E_PORT", businessPort + 1);
  const commercePort = testPort("SMARTCORE_COMMERCE_E2E_PORT", businessPort + 2);
  if (new Set([identityPort, businessPort, inventoryPort, commercePort]).size !== 4) {
    throw new Error("Identity, Business, Inventory, and Commerce acceptance ports must be distinct.");
  }
  if (!opensslBin && spawnSync("openssl", ["version"], { stdio: "ignore" }).status !== 0) {
    throw new Error("OpenSSL was not found; configure P01_OPENSSL_BIN in tools/p01/.env.local.");
  }
  const pathEntries = [
    path.dirname(dotnet),
    opensslBin,
    process.env.PATH ?? "",
  ].filter(Boolean);
  const environment = {
    ...process.env,
    PATH: pathEntries.join(path.delimiter),
    SMARTCORE_DOTNET: dotnet,
    ConnectionStrings__Bff: identityConnectionFor(state, "smartcore_identity_test"),
    ConnectionStrings__BffMigration: identityMigrationConnectionFor(state, "smartcore_identity_test"),
    SMARTCORE_TEST_IDENTITY_CONNECTION: identityConnectionFor(state, "smartcore_identity_test"),
    SMARTCORE_TEST_IDENTITY_MIGRATION_CONNECTION: identityMigrationConnectionFor(state, "smartcore_identity_test"),
    SMARTCORE_TEST_IDENTITY_MIGRATION_DATABASE_URL: identityMigrationDatabaseUrl(state, "smartcore_identity_test"),
    SMARTCORE_TEST_IDENTITY_DATABASE_URL: identityDatabaseUrl(state, "smartcore_identity_test"),
    SMARTCORE_FAGHIH_BFF_CONNECTION_STRING: identityConnectionFor(state, "smartcore_faghih_bff_test"),
    SMARTCORE_FAGHIH_BFF_MIGRATION_CONNECTION_STRING: identityMigrationConnectionFor(state, "smartcore_faghih_bff_test"),
    SMARTCORE_BUSINESS_ADMIN_DATABASE_URL: businessAdminUrl(state, "smartcore_business_test"),
    SMARTCORE_TEST_BUSINESS_RUNTIME_URL: runtimeUrl(state, "smartcore_business_test"),
    SMARTCORE_COMMERCE_TEST_ADMIN_DATABASE_URL: businessAdminUrl(state, "smartcore_commerce_test"),
    SMARTCORE_COMMERCE_TEST_RUNTIME_URL: commerceRuntimeUrl(state, "smartcore_commerce_test"),
    SMARTCORE_INVENTORY_TEST_ADMIN_DATABASE_URL: businessAdminUrl(state, "smartcore_inventory_test"),
    SMARTCORE_INVENTORY_TEST_RUNTIME_URL: inventoryRuntimeUrl(state, "smartcore_inventory_test"),
    SMARTCORE_COMMERCE_HOST_CWD: capabilityRoot,
    SMARTCORE_INVENTORY_HOST_CWD: path.join(workspaceRoot, "repos", "SmartCoreInventory"),
    SMARTCORE_GROWTH_TEST_DATABASE_URL: growthRuntimeUrl(state, "smartcore_growth_test"),
    SMARTCORE_GROWTH_TEST_ADMIN_URL: businessAdminUrl(state, "smartcore_growth_test"),
    SMARTCORE_GROWTH_HOST_CWD: growthRoot,
    SMARTCORE_OWNER_PROVISIONER_DATABASE_URL: ownerProvisionerUrl(state, "smartcore_business_test"),
    SMARTCORE_IDENTITY_OWNER_PROVISIONING_KEY: secret(state, "P01_IDENTITY_OWNER_PROVISIONING_KEY"),
    SMARTCORE_IDENTITY_INVITATION_PROOF_SERVICE_KEY: base64UrlSecret(state, "P01_IDENTITY_INVITATION_PROOF_SERVICE_KEY"),
    SMARTCORE_E2E_PORT_OFFSET: String(portOffset),
    SMARTCORE_IDENTITY_E2E_PORT: String(identityPort),
    SMARTCORE_BUSINESS_E2E_PORT: String(businessPort),
    SMARTCORE_INVENTORY_E2E_PORT: String(inventoryPort),
    SMARTCORE_COMMERCE_E2E_PORT: String(commercePort),
    SMARTCORE_INVENTORY_BFF_SERVICE_KEY: base64UrlSecret(state, "P01_INVENTORY_BFF_SERVICE_KEY"),
    SMARTCORE_INVENTORY_BUSINESS_SERVICE_KEY: base64UrlSecret(state, "P01_BUSINESS_INVENTORY_SERVICE_KEY"),
    SMARTCORE_INVENTORY_CATALOG_SERVICE_KEY: base64UrlSecret(state, "P01_INVENTORY_CATALOG_SERVICE_KEY"),
    SMARTCORE_BUSINESS_INVENTORY_SERVICE_KEY: base64UrlSecret(state, "P01_BUSINESS_INVENTORY_SERVICE_KEY"),
    SMARTCORE_COMMERCE_BFF_SERVICE_KEY: base64UrlSecret(state, "P01_COMMERCE_BFF_SERVICE_KEY"),
    SMARTCORE_COMMERCE_CATALOG_ORIGIN: `http://127.0.0.1:${commercePort}/`,
    SMARTCORE_BUSINESS_COMMERCE_CATALOG_SERVICE_KEY: base64UrlSecret(state, "P01_BUSINESS_COMMERCE_CATALOG_SERVICE_KEY"),
    SMARTCORE_ARAZ_WEB_ROOT: path.join(arazRoot, "public"),
    SMARTCORE_ARAZ_WEB_ENABLED: "true",
    BUSINESS_ENVIRONMENT: "Testing",
    BUSINESS_IDENTITY_ORIGIN: `http://127.0.0.1:${identityPort}/`,
    BUSINESS_INVITATION_ACCEPTANCE_ENABLED: "true",
    BUSINESS_INVITATION_ISSUANCE_ENABLED: "true",
    BUSINESS_CUSTOMER_INTRODUCER_APPROVAL_ENABLED: "true",
    BUSINESS_SELF_SERVICE_CREATION_ENABLED: "true",
    BUSINESS_IDENTITY_OWNER_PROVISIONING_KEY: secret(state, "P01_IDENTITY_OWNER_PROVISIONING_KEY"),
    BUSINESS_OWNER_PROVISIONING_DATABASE_URL: ownerProvisionerUrl(state, "smartcore_business_test"),
    BUSINESS_OWNER_PROVISIONING_ALLOWED_OPERATORS: currentOperatorId(),
    SMARTCORE_BROWSER_E2E: "yes",
    SMARTCORE_OWNER_PROVISIONING_TEST_RESULT: path.join(localRoot, "owner-provisioning-test-result.json"),
    ...(browser ? { SMARTCORE_BROWSER_EXECUTABLE: browser } : {}),
  };

  exec(process.execPath, [npmCli(), "ci"], {
    cwd: businessRoot,
    label: "SmartCoreBusiness locked test dependencies",
  });
  installCapabilityDependencies();
  installInventoryDependencies();
  exec(dotnet, ["restore", identityProject, "--locked-mode"], {
    cwd: identityRoot,
    label: "SmartCoreIdentity locked acceptance restore",
  });
  exec(dotnet, ["restore", identityBffHostProject], {
    cwd: identityRoot,
    label: "SmartCoreIdentity BFF host restore",
  });
  exec(dotnet, ["restore", identityTestProject], {
    cwd: identityRoot,
    label: "SmartCoreIdentity test restore",
  });
  exec(dotnet, ["build", identityProject, "-c", "Release", "--no-restore", "-m:1"], {
    cwd: identityRoot,
    label: "SmartCoreIdentity Release build",
  });
  exec(dotnet, ["build", identityBffHostProject, "-c", "Release", "--no-restore", "-m:1"], {
    cwd: identityRoot,
    label: "SmartCoreIdentity BFF Release build",
  });
  exec(dotnet, ["build", identityTestProject, "-c", "Release", "--no-restore", "-m:1"], {
    cwd: identityRoot,
    label: "SmartCoreIdentity acceptance fixture Release build",
  });
  exec(process.execPath, [npmCli(), "ci"], {
    cwd: identityWebRoot,
    label: "Identity browser application locked dependencies",
  });
  exec(process.execPath, [npmCli(), "ci"], {
    cwd: arazRoot,
    label: "Araz browser acceptance dependencies",
  });
  exec(process.execPath, [npmCli(), "run", "build"], {
    cwd: identityWebRoot,
    env: {
      ...process.env,
      NEXT_PUBLIC_BFF_ACCOUNTS_ENABLED: "true",
      NEXT_PUBLIC_BFF_REGISTRATION_ENABLED: "true",
      NEXT_PUBLIC_BFF_RECOVERY_ENABLED: recoveryEnabled ? "true" : "false",
      NEXT_PUBLIC_PRIVATE_TEST_MODE: "true",
    },
    label: "Identity browser production build",
  });
  exec(process.execPath, [npmCli(), "ci"], {
    cwd: identityWebE2eRoot,
    label: "Identity Playwright locked dependencies",
  });
  if (!browser) {
    exec(process.execPath, [path.join(identityWebE2eRoot, "node_modules", "playwright", "cli.js"), "install", "chromium"], {
      label: "Install pinned Playwright Chromium",
    });
    exec(process.execPath, [path.join(arazRoot, "node_modules", "playwright", "cli.js"), "install", "chromium"], {
      label: "Install pinned Araz Playwright Chromium",
    });
  } else {
    console.log(`Using installed Chromium-based browser for Playwright acceptance: ${path.basename(browser)}.`);
  }
  return { environment, python: pythonEnvironment() };
}

async function testBff(state, { restartDatabase = true, dualFrontend = false, introductionsOnly = false } = {}) {
  if (restartDatabase) await startDatabase();
  else if (!databaseIsRunning()) {
    throw new Error("Safe dual-frontend acceptance requires the existing P01 PostgreSQL cluster to already be running.");
  }
  const { environment, python } = prepareBffAcceptance(state);
  const persistenceResult = environment.SMARTCORE_OWNER_PROVISIONING_TEST_RESULT;
  if (existsSync(persistenceResult)) unlinkSync(persistenceResult);
  provisionDatabases(state);
  provisionCommerceDatabases(state);
  provisionInventoryDatabases(state);
  if (!introductionsOnly && process.env.P01_GROWTH_REFERRAL_E2E === "yes") {
    provisionGrowthDatabases(state);
    runGrowthMigration(state, "smartcore_growth_test");
  }
  runBusinessMigration(state, "smartcore_business_test");
  if (!introductionsOnly) {
    runCommerceMigration(state, "smartcore_commerce_test");
    runInventoryMigration(state, "smartcore_inventory_test");
  }
  runBusinessMigration(state, "smartcore_business_test");
  const smoke = path.join(identityRoot, "scripts", "bff-account-smoke.py");
  console.log("B1: live Identity/BFF/Business HTTP and real Chromium acceptance.");
  const inventoryWriteE2e = !introductionsOnly && process.env.P01_SKIP_INVENTORY_WRITE_E2E !== "yes";
  if (!inventoryWriteE2e) {
    console.log("P01 INVENTORY WRITE acceptance explicitly skipped; this is not a full test-bff pass.");
  }
  exec(python, [smoke], {
    cwd: identityRoot,
    env: {
      ...environment,
      SMARTCORE_B2: "",
      SMARTCORE_B3: "",
      SMARTCORE_BUSINESS_E2E: "yes",
      SMARTCORE_BUSINESS_INTRODUCTIONS_ONLY: introductionsOnly ? "yes" : "",
      SMARTCORE_BROWSER_E2E: introductionsOnly ? "" : environment.SMARTCORE_BROWSER_E2E,
      SMARTCORE_INVENTORY_WRITE_E2E: inventoryWriteE2e ? "yes" : "",
      SMARTCORE_GROWTH_REFERRAL_E2E: !introductionsOnly && process.env.P01_GROWTH_REFERRAL_E2E === "yes" ? "yes" : "",
      ...(!introductionsOnly && process.env.P01_GROWTH_REFERRAL_E2E === "yes"
        ? { SMARTCORE_GROWTH_REFERRAL_E2E: "yes" } : {}),
    },
    label: introductionsOnly
      ? "Isolated B1 customer-introductions acceptance"
      : "Identity/BFF/Business/Commerce/Inventory live B1 acceptance",
  });
  if (introductionsOnly) {
    console.log("B1 customer-introductions target completed; B2, Inventory, Growth, browser, and restart acceptance were not run.");
    return;
  }
  if (!existsSync(persistenceResult)) {
    throw new Error("B1 did not produce the owner provisioning persistence evidence.");
  }
  const ownerTest = JSON.parse(readFileSync(persistenceResult, "utf8"));
  if (restartDatabase) {
    stopDatabase();
    await startDatabase();
    provisionDatabases(state);
    runBusinessMigration(state, "smartcore_business_test");
    runNodeScript("ownerProvisioningPersistenceProbe.js", {}, JSON.stringify({
      adminConnection: businessAdminUrl(state, "smartcore_business_test"),
      runtimeConnection: runtimeUrl(state, "smartcore_business_test"),
      ...ownerTest,
    }));
  }
  runBusinessFixture({
    action: "cleanup-owner-provisioning",
    adminConnection: businessAdminUrl(state, "smartcore_business_test"),
    ...ownerTest,
  });
  unlinkSync(persistenceResult);
  console.log(restartDatabase
    ? "B1 persistent owner fixtures removed only from smartcore_business_test after the PostgreSQL restart proof."
    : "B1 owner fixtures removed only from smartcore_business_test; restart-persistence proof intentionally not run.");
  console.log("B2: live registration, pending-account and mobile/password acceptance.");
  exec(python, [smoke], {
    cwd: identityRoot,
    env: {
      ...environment,
      SMARTCORE_B2: "yes",
      SMARTCORE_B3: "",
      SMARTCORE_BUSINESS_E2E: "",
      ...(process.env.P01_GROWTH_REFERRAL_E2E === "yes"
        ? { SMARTCORE_GROWTH_REFERRAL_E2E: "yes" } : {}),
      ...(dualFrontend ? { SMARTCORE_DUAL_FRONTEND_E2E: "yes" } : {}),
    },
    label: "Identity/BFF live B2 acceptance",
  });
}

async function testBffGrowthReferral(state) {
  if (process.env.P01_GROWTH_REFERRAL_E2E !== "yes") {
    throw new Error("Set P01_GROWTH_REFERRAL_E2E=yes to run the isolated Growth referral acceptance.");
  }
  await startDatabase();
  const { environment, python } = prepareBffAcceptance(state);
  provisionDatabases(state);
  provisionGrowthDatabases(state);
  runGrowthMigration(state, "smartcore_growth_test");
  const smoke = path.join(identityRoot, "scripts", "bff-account-smoke.py");
  console.log("B2: isolated Araz BFF/Chromium platform-referral acceptance.");
  exec(python, [smoke], {
    cwd: identityRoot,
    env: {
      ...environment,
      SMARTCORE_B2: "yes",
      SMARTCORE_B3: "",
      SMARTCORE_BUSINESS_E2E: "",
      SMARTCORE_GROWTH_REFERRAL_E2E: "yes",
    },
    label: "Araz BFF/Chromium Growth referral acceptance",
  });
}

async function testBffRecovery(state) {
  if (process.platform !== "linux") {
    throw new Error("B3 recovery acceptance requires Linux for Identity's private operator socket; the security gate must not be bypassed.");
  }
  await startDatabase();
  const { environment, python } = prepareBffAcceptance(state, { recoveryEnabled: true });
  provisionDatabases(state);
  const smoke = path.join(identityRoot, "scripts", "bff-account-smoke.py");
  console.log("B3: live Identity/BFF account recovery HTTP and real Chromium acceptance.");
  exec(python, [smoke], {
    cwd: identityRoot,
    env: { ...environment, SMARTCORE_B2: "", SMARTCORE_B3: "yes", SMARTCORE_BUSINESS_E2E: "" },
    label: "Identity/BFF live B3 recovery acceptance",
  });
}

function setProbeIds(state) {
  let changed = false;
  for (const name of ["P01_PROBE_BUSINESS_ID", "P01_PROBE_OWNER_PERSON_ID", "P01_PROBE_ORGANIZATION_ID"]) {
    if (!state[name]) {
      state[name] = randomUUID();
      changed = true;
    }
  }
  if (changed) {
    writeFileSync(credentialsPath, Object.entries(state).map(([key, value]) => `${key}=${value}`).join("\n") + "\n");
  }
  return state;
}

function runPersistenceProbe(state) {
  const probe = setProbeIds(state);
  runNodeScript("persistenceProbe.js", {
    BUSINESS_DATABASE_URL: runtimeUrl(state, "smartcore_business_dev"),
    P01_PROBE_BUSINESS_ID: probe.P01_PROBE_BUSINESS_ID,
    P01_PROBE_OWNER_PERSON_ID: probe.P01_PROBE_OWNER_PERSON_ID,
    P01_PROBE_ORGANIZATION_ID: probe.P01_PROBE_ORGANIZATION_ID,
  });
}

function launchDevelopmentHosts(state, frontends) {
  if (existsSync(servicesPath)) throw new Error("P01 service PIDs already exist; run status or stop first.");
  const tls = ensureBffLocalMaterial(state);
  const identityEnvironment = {
    ...connectionEnvironment(state),
    ASPNETCORE_URLS: "http://127.0.0.1:5081",
  };
  const identityProcess = startProcess(resolveDotnet(), [identityDll], identityRoot, "identity", identityEnvironment);
  const serviceState = { identityPid: identityProcess.pid, frontends };
  writeFileSync(servicesPath, JSON.stringify(serviceState, null, 2));
  const businessEnvironment = {
    BUSINESS_ENVIRONMENT: "Development",
    BUSINESS_DATABASE_URL: runtimeUrl(state, "smartcore_business_dev"),
    BUSINESS_IDENTITY_ORIGIN: "http://127.0.0.1:5081",
    BUSINESS_IDENTITY_CLIENT_KEY: secret(state, "P01_IDENTITY_BFF_CLIENT_KEY"),
    BUSINESS_BFF_SERVICE_KEY: base64UrlSecret(state, "P01_BUSINESS_SERVICE_KEY"),
    BUSINESS_IDENTITY_INVITATION_PROOF_KEY: base64UrlSecret(state, "P01_IDENTITY_INVITATION_PROOF_SERVICE_KEY"),
    BUSINESS_INVITATION_ACCEPTANCE_ENABLED: "true",
    BUSINESS_INVITATION_ISSUANCE_ENABLED: "true",
    BUSINESS_INTERNAL_HOST: "127.0.0.1",
    BUSINESS_INTERNAL_PORT: "5180",
  };
  return { identityProcess, businessEnvironment, serviceState, tls };
}

function launchFaghihFrontend() {
  if (!existsSync(path.join(faghihRoot, "public", "index.html"))) {
    throw new Error("Faghihyar static shell is missing public/index.html.");
  }
  return startProcess(process.execPath, [path.join(faghihRoot, "scripts", "dev.mjs")],
    faghihRoot, "faghih-frontend", {
      HOST: "127.0.0.1",
      PORT: "4173",
      BFF_ENABLED: "true",
    });
}

function bffDevelopmentEnvironment(state, tls, portNumber, frontend = "araz") {
  const faghih = frontend === "faghih";
  const environment = {
    ASPNETCORE_ENVIRONMENT: "Development",
    ASPNETCORE_URLS: `http://127.0.0.1:${portNumber}`,
    ConnectionStrings__Bff: identityConnectionFor(state, faghih ? "smartcore_faghih_bff_dev" : "smartcore_identity_dev"),
    Bff__ExternalOrigin: faghih ? "https://127.0.0.2:7444" : "https://localhost:7443",
    Bff__IdentityOrigin: "http://127.0.0.1:5081/",
    Bff__ClientKey: secret(state, "P01_IDENTITY_BFF_CLIENT_KEY"),
    Bff__ReceiptKey: secret(state, "P01_IDENTITY_RECEIPT_KEY"),
    Bff__SessionMacKey: secret(state, faghih ? "P01_FAGHIH_BFF_SESSION_MAC_KEY" : "P01_BFF_SESSION_MAC_KEY"),
    Bff__SessionMaterialKey: secret(state, faghih ? "P01_FAGHIH_BFF_SESSION_MATERIAL_KEY" : "P01_BFF_SESSION_MATERIAL_KEY"),
    Bff__AccountsEnabled: "true",
    Bff__BusinessReadEnabled: "true",
    Bff__BusinessCreationEnabled: faghih ? "false" : "true",
    Bff__BusinessInvitationAcceptanceEnabled: "true",
    Bff__DataProtection__KeyRing: faghih ? tls.faghihRing : tls.ring,
    Bff__DataProtection__CertificatePath: tls.wrapping,
    Bff__DataProtection__CertificatePassword: secret(state, "P01_BFF_DATA_PROTECTION_PASSWORD"),
  };
  environment.Bff__BusinessOrigin = "http://127.0.0.1:5180/";
  environment.Bff__BusinessServiceKey = base64UrlSecret(state, "P01_BUSINESS_SERVICE_KEY");
  if (!faghih) {
    environment.Bff__ArazWebRoot = path.join(arazRoot, "public");
  }
  return environment;
}

function launchDevelopmentIngress(tls, frontend = "araz") {
  const faghih = frontend === "faghih";
  const origin = faghih ? "https://127.0.0.2:7444" : "https://localhost:7443";
  return startProcess(process.execPath, [path.join(identityRoot, "deploy", "development", "https-ingress.mjs")],
    identityRoot, `${frontend}-ingress`, {
      SMARTCORE_INGRESS_ENVIRONMENT: "Development",
      SMARTCORE_INGRESS_ORIGIN: origin,
      SMARTCORE_INGRESS_BIND_HOST: faghih ? "127.0.0.2" : "127.0.0.1",
      SMARTCORE_NEXT_ORIGIN: faghih ? "http://127.0.0.1:4173" : "http://127.0.0.1:3181",
      SMARTCORE_BFF_ORIGINS: faghih
        ? "http://127.0.0.1:5173,http://127.0.0.1:5174"
        : "http://127.0.0.1:5171,http://127.0.0.1:5172",
      SMARTCORE_TLS_KEY: faghih ? tls.faghihKey : tls.key,
      SMARTCORE_TLS_CERT: faghih ? tls.faghihCertificate : tls.certificate,
      SMARTCORE_ARAZ_WEB_ENABLED: faghih ? "false" : "true",
    });
}

async function stopServices() {
  if (!existsSync(servicesPath)) {
    console.log("No P01 Identity/Business process IDs are recorded.");
    return;
  }
  const services = JSON.parse(readFileSync(servicesPath, "utf8"));
  const ingressPids = (services.ingressPids ?? []).map((entry) => typeof entry === "number" ? entry : entry.pid);
  for (const pid of [
    ...ingressPids, services.ingressPid, ...(services.frontendPids ?? []),
    ...(services.bffPids ?? []), services.businessPid, services.identityPid,
  ]) {
    if (!pid) continue;
    try { process.kill(pid); } catch (error) {
      if (error.code !== "ESRCH") throw error;
    }
  }
  const fs = await import("node:fs/promises");
  await fs.unlink(servicesPath);
  console.log("Stopped only the recorded P01 Identity, Business, BFF and ingress process IDs.");
}

async function status(state) {
  if (!existsSync(credentialsPath)) {
    console.log("P01 local PostgreSQL is not initialized.");
    return;
  }
  await startDatabase();
  console.log(`P01 PostgreSQL is running on 127.0.0.1:${port}.`);
  if (!existsSync(servicesPath)) {
    console.log("Identity and Business are not recorded as running.");
    return;
  }
  const services = JSON.parse(readFileSync(servicesPath, "utf8"));
  if (services.identityPid) await assertHealthy("http://127.0.0.1:5081/health/ready", "SmartCoreIdentity");
  if (services.businessPid) await assertHealthy("http://127.0.0.1:5180/health/ready", "SmartCoreBusiness");
  for (const portNumber of services.bffPorts ?? []) {
    await assertHealthy(`http://127.0.0.1:${portNumber}/health/ready`, `SmartCore BFF ${portNumber}`);
  }
  if (services.frontendPids?.length) {
    await assertHealthy("http://127.0.0.1:4173/app-config.json", "Faghihyar static shell");
  }
  const ingressRecords = services.ingressPids ?? (services.ingressPid ? [
    { pid: services.ingressPid, origin: "https://localhost:7443", certificate: path.join(localRoot, "bff", "localhost.crt") },
  ] : []);
  for (const ingress of ingressRecords) {
    await assertHttpsHealthy(`${ingress.origin}/health/ready`, `${ingress.origin} HTTPS ingress`, ingress.certificate);
  }
}

async function main() {
  if (command === "doctor") {
    const nodeMajor = Number(process.versions.node.split(".")[0]);
    if (nodeMajor !== 24) throw new Error(`Node.js 24 required; found ${process.versions.node}.`);
    console.log(`Node.js ${process.versions.node}`);
    const npmEntry = npmCli();
    console.log(`npm CLI ${npmEntry}`);
    const npmVersion = exec(process.execPath, [npmEntry, "--version"], {
      cwd: platformRoot,
      label: "npm version check",
      capture: true,
    });
    console.log(`npm ${npmVersion}`);
    if (!postgresBin || !existsSync(postgresExecutable("initdb"))) {
      throw new Error("PostgreSQL 18 binaries not found; configure P01_POSTGRES_BIN in .env.local.");
    }
    exec(postgresExecutable("psql"), ["--version"]);
    const sdk = exec(resolveDotnet(), ["--version"], {
      cwd: identityRoot, label: ".NET SDK check", capture: true,
    });
    if (!sdk.startsWith("10.")) throw new Error(`SmartCoreIdentity requires .NET 10; selected ${sdk}.`);
    console.log(`.NET SDK ${sdk} selected by SmartCoreIdentity/global.json`);
    console.log(existsSync(credentialsPath) ? "P01 local database credentials are initialized." : "P01 local database is not initialized; run db-init.");
    return;
  }
  if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error("Invalid P01 PostgreSQL port.");
  if (!postgresBin) throw new Error("Set P01_POSTGRES_BIN in tools/p01/.env.local.");

  if (command === "db-init") {
    if (existsSync(credentialsPath) || existsSync(dataDirectory)) {
      throw new Error("P01 local database already exists; initialization will not replace existing data.");
    }
    mkdirSync(localRoot, { recursive: true });
    restrictDirectoryAccess(localRoot);
    const secrets = {
      P01_POSTGRES_BIN: postgresBin,
      P01_POSTGRES_PORT: String(port),
      P01_ADMIN_PASSWORD: newSecret(),
      P01_MIGRATION_PASSWORD: newSecret(),
      P01_RUNTIME_PASSWORD: newSecret(),
      P01_CAPABILITY_MIGRATION_PASSWORD: newSecret(),
      P01_CAPABILITY_RUNTIME_PASSWORD: newSecret(),
      P01_COMMERCE_MIGRATION_PASSWORD: newSecret(),
      P01_COMMERCE_RUNTIME_PASSWORD: newSecret(),
      P01_INVENTORY_MIGRATION_PASSWORD: newSecret(),
      P01_INVENTORY_RUNTIME_PASSWORD: newSecret(),
      P01_GROWTH_MIGRATION_PASSWORD: newSecret(),
      P01_GROWTH_RUNTIME_PASSWORD: newSecret(),
      P01_OWNER_PROVISIONER_PASSWORD: newSecret(),
      P01_IDENTITY_PASSWORD: newSecret(),
      P01_IDENTITY_MIGRATION_PASSWORD: newSecret(),
      P01_IDENTITY_MAC_KEY: newSecret(),
      P01_IDENTITY_MATERIAL_KEY: newSecret(),
      P01_IDENTITY_SIGNING_KEY: newSecret(),
      P01_IDENTITY_BFF_CLIENT_KEY: newSecret(),
      P01_IDENTITY_RECEIPT_KEY: newSecret(),
      P01_IDENTITY_OWNER_PROVISIONING_KEY: newSecret(),
      P01_IDENTITY_INVITATION_PROOF_SERVICE_KEY: newSecret(),
      P01_BUSINESS_SERVICE_KEY: newSecret(),
      P01_INVENTORY_BFF_SERVICE_KEY: newSecret(),
      P01_INVENTORY_CATALOG_SERVICE_KEY: newSecret(),
      P01_BUSINESS_INVENTORY_SERVICE_KEY: newSecret(),
      P01_COMMERCE_BFF_SERVICE_KEY: newSecret(),
      P01_BUSINESS_COMMERCE_CATALOG_SERVICE_KEY: newSecret(),
      P01_BFF_SESSION_MAC_KEY: newSecret(),
      P01_BFF_SESSION_MATERIAL_KEY: newSecret(),
      P01_BFF_DATA_PROTECTION_PASSWORD: newSecret(),
      P01_BFF_TLS_PASSWORD: newSecret(),
    };
    saveCredentials(secrets);
    const passwordFile = path.join(localRoot, "initdb-password.tmp");
    writeFileSync(passwordFile, secrets.P01_ADMIN_PASSWORD, { encoding: "ascii", mode: 0o600, flag: "wx" });
    restrictFileAccess(passwordFile);
    try {
      runPostgresBinary("initdb", [
        "-D", dataDirectory, "-U", "p01_admin",
        "--auth-local=scram-sha-256", "--auth-host=scram-sha-256",
        `--pwfile=${passwordFile}`, "--encoding=UTF8",
      ], { label: "Initialize private P01 PostgreSQL cluster" });
    } finally {
      const fs = await import("node:fs/promises");
      await fs.unlink(passwordFile).catch(() => {});
    }
    await startDatabase();
    provisionDatabases(secrets);
    console.log("Initialized a dedicated loopback PostgreSQL cluster; local credentials are stored outside the repositories.");
    return;
  }

  const state = loadCredentials();
  if (command === "db-start") {
    await startDatabase();
    console.log(`P01 PostgreSQL is ready on 127.0.0.1:${port}.`);
  } else if (command === "db-stop") {
    stopDatabase();
    console.log("Stopped only the P01-managed PostgreSQL cluster.");
  } else if (command === "prepare") {
    await startDatabase();
    prepare(state);
    console.log("Prepared the existing Business, Identity and LegalServices Development databases.");
  } else if (command === "test") {
    await startDatabase();
    provisionDatabases(state);
    runBusinessMigration(state, "smartcore_business_test");
    runBusinessMigration(state, "smartcore_business_test");
    runIdentityMigration(state, "smartcore_identity_test");
    runBffMigration(state, "smartcore_identity_test");
    installCapabilityDependencies();
    provisionLegalServices(state, "smartcore_business_test");
    runLegalServicesMigration(state, "smartcore_business_test");
    runLegalServicesMigration(state, "smartcore_business_test");
    exec(process.execPath, [npmCli(), "run", "test:unit"], {
      cwd: capabilityRoot,
      label: "SmartCoreBusinessCapability unit tests",
    });
    exec(process.execPath, [npmCli(), "run", "test:legal-services"], {
      cwd: capabilityRoot,
      env: {
        ...process.env,
        LEGAL_SERVICES_TEST_ADMIN_DATABASE_URL: businessAdminUrl(state, "smartcore_business_test"),
        LEGAL_SERVICES_TEST_RUNTIME_DATABASE_URL: capabilityRuntimeUrl(state, "smartcore_business_test"),
        LEGAL_SERVICES_TEST_IDENTITY_DATABASE_URL: identityDatabaseUrl(state, "smartcore_identity_test"),
      },
      label: "LegalServices restricted PostgreSQL integration tests",
    });
    exec(process.execPath, [npmCli(), "run", "test:all"], {
      cwd: businessRoot,
      env: {
        ...process.env,
        BUSINESS_MIGRATION_DATABASE_URL: migrationUrl(state, "smartcore_business_test"),
        SMARTCORE_TEST_POSTGRES_URL: businessAdminUrl(state, "smartcore_business_test"),
        SMARTCORE_TEST_BUSINESS_RUNTIME_URL: runtimeUrl(state, "smartcore_business_test"),
        SMARTCORE_TEST_BUSINESS_PROVISIONER_URL: ownerProvisionerUrl(state, "smartcore_business_test"),
      },
      label: "Business unit and live PostgreSQL tests",
    });
    exec(resolveDotnet(), ["run", "--project", identityTestProject, "--configuration", "Release", "--no-restore"], {
      cwd: identityRoot,
      env: {
        ...process.env,
        PATH: `${path.dirname(resolveDotnet())};${process.env.PATH ?? ""}`,
        SMARTCORE_TEST_DB: identityMigrationConnectionFor(state, "smartcore_identity_test"),
        SMARTCORE_TEST_RUNTIME_DB: identityConnectionFor(state, "smartcore_identity_test"),
        SMARTCORE_TEST_ALLOW_RESET: "yes",
        SMARTCORE_TEST_ENGINE: "P01 isolated PostgreSQL 18 test database",
      },
      label: "SmartCoreIdentity PostgreSQL Development/Testing suite",
    });
  } else if (command === "test-bff") {
    await testBff(state);
  } else if (command === "test-bff-introductions") {
    await testBff(state, { introductionsOnly: true });
  } else if (command === "test-bff-growth-referral") {
    await testBffGrowthReferral(state);
  } else if (command === "test-bff-dual") {
    await testBff(state, { restartDatabase: false, dualFrontend: true });
  } else if (command === "test-bff-recovery") {
    await testBffRecovery(state);
  } else if (command === "verify-persistence") {
    await startDatabase();
    provisionDatabases(state);
    runBusinessMigration(state, "smartcore_business_dev");
    runBusinessMigration(state, "smartcore_business_dev");
    runPersistenceProbe(state);
    stopDatabase();
    await startDatabase();
    runPersistenceProbe(state);
  } else if (command === "start") {
    const selection = process.argv[3] ?? "araz";
    if (!["araz", "faghih", "both"].includes(selection)) {
      throw new Error("Choose one frontend selection: araz, faghih, or both.");
    }
    const frontends = selection === "both" ? ["araz", "faghih"] : [selection];
    archiveStaleServices();
    const endpoints = [
      { host: "127.0.0.1", port: 5081 },
      { host: "127.0.0.1", port: 5180 },
      ...(frontends.includes("araz") ? [
        { host: "127.0.0.1", port: 5171 },
        { host: "127.0.0.1", port: 5172 },
        { host: "127.0.0.1", port: 7443 },
      ] : []),
      ...(frontends.includes("faghih") ? [
        { host: "127.0.0.1", port: 4173 },
        { host: "127.0.0.1", port: 5173 },
        { host: "127.0.0.1", port: 5174 },
        { host: "127.0.0.2", port: 7444 },
      ] : []),
    ];
    await assertPortsAvailable(endpoints);
    await startDatabase();
    prepare(state);
    const { identityProcess, businessEnvironment, serviceState, tls } = launchDevelopmentHosts(state, frontends);
    const started = [identityProcess.pid];
    try {
      await assertHealthy("http://127.0.0.1:5081/health/live", "SmartCoreIdentity live");
      await assertHealthy("http://127.0.0.1:5081/health/ready", "SmartCoreIdentity ready");
      {
        const businessProcess = startProcess(
          process.execPath, ["src/http/businessReadHost.js"], businessRoot, "business", businessEnvironment,
        );
        started.push(businessProcess.pid);
        serviceState.businessPid = businessProcess.pid;
        writeFileSync(servicesPath, JSON.stringify(serviceState, null, 2));
        await assertHealthy("http://127.0.0.1:5180/health/ready", "SmartCoreBusiness ready");
      }
      serviceState.bffPids = [];
      serviceState.bffPorts = [];
      const bffPorts = frontends.flatMap((frontend) => frontend === "araz" ? [5171, 5172] : [5173, 5174]);
      for (const bffPort of bffPorts) {
        const frontend = bffPort >= 5173 ? "faghih" : "araz";
        const bffProcess = startProcess(resolveDotnet(), [identityBffHostDll], identityRoot,
          `bff-${bffPort}`, bffDevelopmentEnvironment(state, tls, bffPort, frontend));
        started.push(bffProcess.pid);
        serviceState.bffPids.push(bffProcess.pid);
        serviceState.bffPorts.push(bffPort);
        writeFileSync(servicesPath, JSON.stringify(serviceState, null, 2));
        await assertHealthy(`http://127.0.0.1:${bffPort}/health/ready`, `SmartCore BFF ${bffPort}`);
      }
      serviceState.ingressPids = [];
      serviceState.frontendPids = [];
      if (frontends.includes("faghih")) {
        const frontendProcess = launchFaghihFrontend();
        started.push(frontendProcess.pid);
        serviceState.frontendPids.push(frontendProcess.pid);
        writeFileSync(servicesPath, JSON.stringify(serviceState, null, 2));
        await assertHealthy("http://127.0.0.1:4173/app-config.json", "Faghihyar static shell");
      }
      for (const frontend of frontends) {
        const ingressProcess = launchDevelopmentIngress(tls, frontend);
        started.push(ingressProcess.pid);
        const ingress = frontend === "faghih"
          ? { pid: ingressProcess.pid, origin: "https://127.0.0.2:7444", certificate: tls.faghihCertificate }
          : { pid: ingressProcess.pid, origin: "https://localhost:7443", certificate: tls.certificate };
        serviceState.ingressPids.push(ingress);
        writeFileSync(servicesPath, JSON.stringify(serviceState, null, 2));
        await assertHttpsHealthy(`${ingress.origin}/health/ready`, `${frontend} HTTPS ingress`, ingress.certificate);
        console.log(`${frontend} is ready at ${ingress.origin}/ (Development only).`);
      }
    } catch (error) {
      for (const pid of [...started].reverse()) {
        if (pid) {
          try { process.kill(pid); } catch (stopError) {
            if (stopError.code !== "ESRCH") console.error(`Could not stop P01 child process ${pid} (${stopError.code}).`);
          }
        }
      }
      const fs = await import("node:fs/promises");
      await fs.unlink(servicesPath).catch(() => {});
      throw error;
    }
  } else if (command === "owner-provision") {
    const allowed = (localConfig.P01_OWNER_PROVISIONING_ALLOWED_OPERATORS ?? "")
      .split(";").map((value) => value.trim()).filter(Boolean);
    const operator = currentOperatorId();
    if (allowed.length === 0 || !allowed.includes(operator)) {
      throw new Error("Configure the current Windows account in P01_OWNER_PROVISIONING_ALLOWED_OPERATORS before provisioning.");
    }
    if (!existsSync(servicesPath)) throw new Error("Start the local Development Identity/Business/BFF hosts before provisioning.");
    const services = JSON.parse(readFileSync(servicesPath, "utf8"));
    if (!services.identityPid || !services.businessPid) {
      throw new Error("Identity and Business must be recorded as running before owner provisioning.");
    }
    exec(process.execPath, [path.join(businessRoot, "scripts", "provisionOwner.js"), ...process.argv.slice(3)], {
      cwd: businessRoot,
      env: protectedProcessEnvironment({
        BUSINESS_ENVIRONMENT: "Development",
        BUSINESS_IDENTITY_ORIGIN: "http://127.0.0.1:5081/",
        BUSINESS_IDENTITY_OWNER_PROVISIONING_KEY: secret(state, "P01_IDENTITY_OWNER_PROVISIONING_KEY"),
        BUSINESS_OWNER_PROVISIONING_DATABASE_URL: ownerProvisionerUrl(state, "smartcore_business_dev"),
        BUSINESS_OWNER_PROVISIONING_ALLOWED_OPERATORS: allowed.join(";"),
      }),
      label: "P01 authorized owner provisioning",
    });
  } else if (command === "stop") {
    await stopServices();
  } else if (command === "status") {
    await status(state);
  } else {
    throw new Error(`Unknown P01 command: ${command}`);
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
