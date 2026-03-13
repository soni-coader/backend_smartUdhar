/**
 * Script to add device fingerprint parameter to all protected routes
 * 
 * This script systematically adds the x-device-fingerprint header parameter
 * to all routes that have security: [ - bearerAuth: [] ] in their Swagger documentation
 */

const fs = require('fs');
const path = require('path');
const logger = require('../logger');

const fingerprintParam = `      - in: header
        name: x-device-fingerprint
        required: true
        schema:
          type: string
        description: Device fingerprint for security verification (required for all protected routes)`;

const filesToUpdate = [
  'routes/store/auth/authRoutes.js',
  'routes/store/profile/profileRoutes.js',
  'routes/store/customer/customerRoutes.js',
  'routes/store/product/productRoutes.js',
  'routes/store/invoice/invoiceRoute.js',
  'routes/store/staff/staffRoutes.js',
  'routes/store/expense/expenseRoutes.js',
  'routes/store/settings/settingsRoutes.js',
  'routes/store/settings/generalSettingRoutes.js',
  'routes/store/settings/invoiceCustomisation.js',
  'routes/store/creditScore/creditScore.js',
  'routes/store/reports/reports.js',
  'routes/admin/auth/authRoutes.js',
  'routes/admin/dashboard/dashboard.js',
  'routes/admin/strore/store.js',
  'routes/admin/strore/customerRoutes.js',
  'routes/admin/strore/productRoutes.js',
  'routes/admin/strore/staffRoutes.js',
  'routes/admin/strore/invoiceRoutes.js',
  'routes/admin/strore/expenseRoutes.js',
  'routes/admin/plans/planRoutes.js',
  'routes/admin/notifications/notifications.js',
  'routes/admin/notifications/notificationType.js'
];

function addFingerprintToRoute(content) {
  // Pattern 1: Routes with security but no parameters section
  // Match: security: [ - bearerAuth: [] ] followed by requestBody or responses
  let modified = false;
  
  // Pattern for routes with security but no parameters
  const noParamsPattern = /(security:\s*\[?\s*-?\s*bearerAuth[\s\S]*?\]\s*)(\n\s*)(requestBody|responses):/g;
  content = content.replace(noParamsPattern, (match, security, spacing, next) => {
    if (!match.includes('x-device-fingerprint')) {
      modified = true;
      return security + spacing + 'parameters:' + spacing + '      - in: header' + spacing +
        '        name: x-device-fingerprint' + spacing +
        '        required: true' + spacing +
        '        schema:' + spacing +
        '          type: string' + spacing +
        '        description: Device fingerprint for security verification (required for all protected routes)' +
        spacing + spacing + next + ':';
    }
    return match;
  });

  // Pattern 2: Routes with security and parameters section (need to add fingerprint to existing parameters)
  // Match: security: [ - bearerAuth: [] ] ... parameters: [ ... existing params ... ]
  const withParamsPattern = /(security:\s*\[?\s*-?\s*bearerAuth[\s\S]*?\]\s*parameters:\s*\[?)([\s\S]*?)(\n\s*\])/g;
  content = content.replace(withParamsPattern, (match, before, params, closing) => {
    // Check if fingerprint already exists
    if (params.includes('x-device-fingerprint')) {
      return match;
    }
    
    // Check if there are existing parameters
    if (params.trim().length === 0 || params.trim() === ']') {
      // No parameters yet
      modified = true;
      return before + fingerprintParam + closing;
    } else {
      // Has parameters, add fingerprint after the last parameter
      // Find the last parameter block
      const paramBlocks = params.match(/(\s+-?\s+in:\s+(?:path|query|header)[\s\S]*?(?=\s+-?\s+in:|\s*\]|\s*requestBody|\s*responses))/g);
      if (paramBlocks && paramBlocks.length > 0) {
        // Get everything before the last parameter, then add fingerprint, then the rest
        const lastParamIndex = params.lastIndexOf(paramBlocks[paramBlocks.length - 1]);
        const beforeLastParam = params.substring(0, lastParamIndex + paramBlocks[paramBlocks.length - 1].length);
        const afterLastParam = params.substring(lastParamIndex + paramBlocks[paramBlocks.length - 1].length);
        
        // Remove the closing bracket if it's there
        const cleanAfter = afterLastParam.replace(/^\s*\]/, '');
        
        modified = true;
        return before + beforeLastParam + '\n' + fingerprintParam + '\n' + cleanAfter + closing;
      }
    }
    
    return match;
  });

  // Update 401 responses to mention fingerprint
  content = content.replace(
    /(401:\s*description:\s*["'])(Unauthorized[^"']*?)(["'])/g,
    (match, before, desc, after) => {
      if (!desc.includes('fingerprint') && !desc.includes('token')) {
        modified = true;
        return before + 'Unauthorized - Missing or invalid token/fingerprint' + after;
      } else if (desc.includes('token') && !desc.includes('fingerprint')) {
        modified = true;
        return before + desc.replace('token', 'token/fingerprint') + after;
      }
      return match;
    }
  );

  return { content, modified };
}

// Process all files
logger.info('Updating routes with device fingerprint parameter...\n');

let totalUpdated = 0;
filesToUpdate.forEach(filePath => {
  const fullPath = path.join(__dirname, '..', filePath);
  
  if (!fs.existsSync(fullPath)) {
    logger.warn(`⚠️  File not found: ${filePath}`);
    return;
  }

  try {
    const content = fs.readFileSync(fullPath, 'utf8');
    
    // Check if file has protected routes
    if (!content.includes('bearerAuth') || !content.includes('common.tokenmiddleware')) {
      logger.warn(`⏭️  Skipping: ${filePath} (no protected routes)`);
      return;
    }

    const { content: updatedContent, modified } = addFingerprintToRoute(content);
    
    if (modified) {
      fs.writeFileSync(fullPath, updatedContent, 'utf8');
      logger.info(`✅ Updated: ${filePath}`);
      totalUpdated++;
    } else {
      logger.info(`✓ Already updated: ${filePath}`);
    }
  } catch (error) {
    logger.error(`❌ Error processing ${filePath}:`, error.message);
  }
});

logger.info(`\n✅ Total files updated: ${totalUpdated}`);
logger.info('\n⚠️  Note: Please review the changes and test the routes to ensure everything works correctly.');
logger.info('⚠️  Some routes may need manual adjustment due to different formatting patterns.');

