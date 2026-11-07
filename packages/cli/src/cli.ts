#!/usr/bin/env node
import { program } from "commander";

import { VERSION } from "./index.js";
import { auditCommand } from "./commands/audit.js";

program
  .name("leanloop")
  .description("LeanLoop: AI agent cost & waste detector")
  .version(VERSION);

program.addCommand(auditCommand);

program.parse();
