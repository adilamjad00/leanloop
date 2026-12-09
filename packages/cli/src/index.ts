// CLI package index
import manifest from "../package.json";

export const VERSION = manifest.version;

export { auditCommand } from "./commands/audit.js";
