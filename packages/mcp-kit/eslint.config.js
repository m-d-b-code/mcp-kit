// Linted the way every project is, through mcp-kit-dev's built exports.
import { mcpProjectConfig } from "@m-d-b-code/mcp-kit-dev/eslint";

export default mcpProjectConfig({ root: import.meta.dirname });
