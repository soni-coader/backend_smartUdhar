const fs = require('fs');
const path = require('path');
const glob = require('glob');

/**
 * Script to add device fingerprint parameter to all protected routes in Swagger documentation
 * 
 * This script:
 * 1. Finds all route files in the routes directory
 * 2. Identifies protected routes (routes with common.tokenmiddleware)
 * 3. Adds the x-device-fingerprint header parameter to their Swagger docs
 * 
 * Usage: node scripts/add-fingerprint-to-swagger.js
 */

const fingerprintParam = `      - in: header
        name: x-device-fingerprint
        required: true
        schema:
          type: string
        description: Device fingerprint for security verification (required for all protected routes)`;

function addFingerprintToRoute(filePath) {
  try {
    let content = fs.readFileSync(filePath, 'utf8');
    let modified = false;

    // Check if file has protected routes (common.tokenmiddleware)
    if (!content.includes('common.tokenmiddleware')) {
      return false;
    }

    // Pattern to match Swagger documentation blocks for protected routes
    // Look for routes with security: [ - bearerAuth: [] ]
    const swaggerBlockRegex = /(\/\*\*[\s\S]*?@swagger[\s\S]*?security:\s*\[?\s*-?\s*bearerAuth[\s\S]*?parameters:\s*\[?)([\s\S]*?)(\s*\*\/)/g;

    content = content.replace(swaggerBlockRegex, (match, before, paramsSection, after) => {
      // Check if fingerprint parameter already exists
      if (paramsSection.includes('x-device-fingerprint')) {
        return match; // Already has fingerprint, skip
      }

      // Check if there are any parameters
      if (paramsSection.trim().length === 0 || paramsSection.trim() === ']') {
        // No parameters yet, add fingerprint as first parameter
        const newParams = `\n      ${fingerprintParam}\n`;
        modified = true;
        return before + newParams + after;
      } else {
        // Has parameters, add fingerprint after the last parameter
        // Find the last parameter and add fingerprint after it
        const lastParamMatch = paramsSection.match(/(.*)(\s+-?\s+in:\s+(?:path|query|header)[\s\S]*?)(\s*\])?$/);
        if (lastParamMatch) {
          modified = true;
          return before + paramsSection + `\n      ${fingerprintParam}\n` + after;
        }
      }

      return match;
    });

    if (modified) {
      fs.writeFileSync(filePath, content, 'utf8');
      console.log(`✓ Updated: ${filePath}`);
      return true;
    }

    return false;
  } catch (error) {
    console.error(`Error processing ${filePath}:`, error.message);
    return false;
  }
}

// Find all route files
const routeFiles = glob.sync('routes/**/*.js', { cwd: __dirname + '/..' });

console.log(`Found ${routeFiles.length} route files\n`);
console.log('Adding device fingerprint parameter to protected routes...\n');

let updatedCount = 0;
routeFiles.forEach(file => {
  const filePath = path.join(__dirname, '..', file);
  if (addFingerprintToRoute(filePath)) {
    updatedCount++;
  }
});

console.log(`\n✓ Updated ${updatedCount} files`);
console.log('Note: You may need to manually verify and adjust the formatting in some files.');

