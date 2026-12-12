"use strict";

function _toConsumableArray(r) { return _arrayWithoutHoles(r) || _iterableToArray(r) || _unsupportedIterableToArray(r) || _nonIterableSpread(); }
function _nonIterableSpread() { throw new TypeError("Invalid attempt to spread non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method."); }
function _unsupportedIterableToArray(r, a) { if (r) { if ("string" == typeof r) return _arrayLikeToArray(r, a); var t = {}.toString.call(r).slice(8, -1); return "Object" === t && r.constructor && (t = r.constructor.name), "Map" === t || "Set" === t ? Array.from(r) : "Arguments" === t || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t) ? _arrayLikeToArray(r, a) : void 0; } }
function _iterableToArray(r) { if ("undefined" != typeof Symbol && null != r[Symbol.iterator] || null != r["@@iterator"]) return Array.from(r); }
function _arrayWithoutHoles(r) { if (Array.isArray(r)) return _arrayLikeToArray(r); }
function _arrayLikeToArray(r, a) { (null == a || a > r.length) && (a = r.length); for (var e = 0, n = Array(a); e < a; e++) n[e] = r[e]; return n; }
// Stamp all [Dashboard] log prefixes with the generator version.
// Applied as a post-processing step so every console.log/warn/error
// in the generated viewmodel automatically includes the version.
function _stampVersion(code) {
  var ver = (typeof WIZARD_VERSION !== 'undefined') ? WIZARD_VERSION : '3.0.0';
  return code.replace(/\[Dashboard\]/g, '[Dashboard v' + ver + ']');
}

// Reduce a base URL to its origin. centralUrl / contentUrl are prefixed onto a relative
// link that already carries its own path, so any path left here is duplicated: a centralUrl
// of https://site.etrieve.cloud/central produced /central/central/submissions?taskId=...
// View links, which the SPA router never resolves. Reported by Oakton 2026-08-17.
function originOnly(val) {
  if (typeof normalizeUrl === 'function') return normalizeUrl(val || '');
  return (val || '').trim().replace(/\/+$/, '').replace(/([^:\/])[\/?#].*$/, '$1');
}

function generateViewModelJS() {
  var style = State.selectedStyle || 'simple-status';
  var vm;
  switch (style) {
    case 'simple-status':
    case 'request-type':
      vm = generateVM_simple(); break;
    case 'expandable':
    case 'pdf-signatures':
    case 'award-nominations':
      vm = generateVM_expandable(); break;
    case 'alpha-split':
      vm = generateVM_alphaSplit(); break;
    case 'claims':
      vm = generateVM_claims(); break;
    case 'workflow-actions':
      vm = generateVM_workflow(); break;
    case 'survey-analytics':
      vm = generateVM_survey(); break;
    case 'committee-voting':
      vm = generateVM_voting(); break;
    case 'cards-dashboard':
      vm = generateVM_cards(); break;
    case 'bulk-actions':
      vm = generateVM_bulkActions(); break;
    default:
      vm = generateVM_simple(); break;
  }
  return _stampVersion(vm);
}
function generateIndexHTML() {
  var style = State.selectedStyle || 'simple-status';
  switch (style) {
    case 'simple-status':
    case 'request-type':
      return generateHTML_simple();
    case 'expandable':
    case 'pdf-signatures':
    case 'award-nominations':
      return generateHTML_expandable();
    case 'alpha-split':
      return generateHTML_alphaSplit();
    case 'claims':
      return generateHTML_claims();
    case 'workflow-actions':
      return generateHTML_workflow();
    case 'survey-analytics':
      return generateHTML_survey();
    case 'committee-voting':
      return generateHTML_voting();
    case 'cards-dashboard':
      return generateHTML_cards();
    case 'bulk-actions':
      return generateHTML_bulkActions();
    default:
      return generateHTML_simple();
  }
}
// Resolve a stored field id/value to the SQL alias used as the row key. Content fields
// store a numeric FieldID, but generated columns are keyed by alias, so cards/survey
// mappings must translate id -> alias (mirrors how detailFields already does it).
function resolveFieldAlias(v) {
  if (v === '' || v == null) return v;
  var all = (typeof getAllFields === 'function') ? getAllFields() : [];
  var f = all.find(function (x) { return x.id === v || String(x.id) === String(v); });
  return f ? (f.alias || f.id) : v;
}
// Pick a reliable date column for the runtime date-range filter, or null.
// Forms have a universal SubmittedDate. Content uses a selected date-typed field.
// Combined is intentionally skipped: document rows have no SubmittedDate, so a date
// filter would hide every document.
function detectDateField() {
  if (State.mode === 'forms') return { field: 'SubmittedDate', label: 'Submitted' };
  if (State.mode === 'content') {
    var fields = (typeof getAllFields === 'function') ? getAllFields() : [];
    var sel = State.selectedFields || [];
    for (var i = 0; i < fields.length; i++) {
      var f = fields[i];
      if (!hasSelection(sel, f.id)) continue;
      if (f.type === 'date' || /date/i.test(f.alias || '') || /date/i.test(f.name || '')) {
        return { field: f.alias || f.name, label: f.name };
      }
    }
  }
  return null;
}
function generateConfigJS() {
  var swimlaneConfigs = State.swimlanes.map(function (sl) {
    var filterStr = sl.filters && sl.filters.length > 0 ? sl.filters.map(function (f) {
      // Use sqlAlias (actual SQL column name) instead of display name for row lookups
      var fieldKey = f.sqlAlias || f.fieldName;
      return "{ field: '".concat(escapeJS(fieldKey), "', values: [").concat((f.values || []).map(function (v) {
        return "'".concat(escapeJS(v), "'");
      }).join(', '), "] }");
    }).join(', ') : '';
    return "    { name: '".concat(escapeJS(sl.name), "', filters: [").concat(filterStr, "] }");
  }).join(',\n');
  var styleConfigBlock = '';
  var sc = State.styleConfig;
  var style = State.selectedStyle || 'simple-status';
  if (style === 'claims') {
    styleConfigBlock = "\n    // Claims system config\n    claims: {\n        filterChips: ".concat(JSON.stringify(sc.filterChips), ",\n        ageBadgeThresholds: { warning: ").concat(sc.ageBadgeWarning || 30, ", critical: ").concat(sc.ageBadgeCritical || 60, " }\n    },\n    currentUser: '', // Set to logged-in user");
  } else if (style === 'committee-voting') {
    styleConfigBlock = "\n    // Committee voting config\n    voting: {\n        members: ".concat(JSON.stringify(sc.committeeMembers, null, 8), "\n    },\n    currentUser: '', // Set to logged-in user");
  } else if (style === 'expandable' || style === 'pdf-signatures' || style === 'award-nominations') {
    var allFields = getAllFields();
    var detailFieldDefs = (sc.detailFields || []).map(function (id) {
      var f = allFields.find(function (x) {
        return String(x.id) === String(id);
      });
      return f ? "{ field: '".concat(escapeJS(f.alias || f.id), "', label: '").concat(escapeJS(f.name), "' }") : "{ field: '".concat(escapeJS(id), "', label: '").concat(escapeJS(id), "' }");
    });
    styleConfigBlock = "\n    // Expandable row detail fields\n    expandable: {\n        detailFields: [".concat(detailFieldDefs.join(', '), "]\n    },");
  } else if (style === 'alpha-split') {
    styleConfigBlock = "\n    // Alpha split config\n    alphaSplit: {\n        nameField: '".concat(escapeJS(sc.nameField || 'LastName'), "',\n        ranges: ").concat(JSON.stringify(sc.alphaRanges), "\n    },");
  } else if (style === 'workflow-actions') {
    styleConfigBlock = "\n    // Workflow action buttons per swimlane\n    workflowActions: ".concat(JSON.stringify(supportedActions(), null, 8), ",");
  } else if (style === 'survey-analytics') {
    styleConfigBlock = "\n    // Survey field mappings\n    survey: {\n        ratingField: '".concat(escapeJS(resolveFieldAlias(sc.ratingField) || ''), "',\n        commentField: '").concat(escapeJS(resolveFieldAlias(sc.commentField) || ''), "',\n        departmentField: '").concat(escapeJS(resolveFieldAlias(sc.departmentField) || ''), "'\n    },");
  } else if (style === 'cards-dashboard') {
    styleConfigBlock = "\n    // Card layout field mappings\n    cards: {\n        titleField: '".concat(escapeJS(resolveFieldAlias(sc.cardTitleField) || ''), "',\n        statusField: '").concat(escapeJS(resolveFieldAlias(sc.cardStatusField) || ''), "',\n        leadField: '").concat(escapeJS(resolveFieldAlias(sc.cardLeadField) || ''), "',\n        budgetField: '").concat(escapeJS(resolveFieldAlias(sc.cardBudgetField) || ''), "'\n    },");
  } else if (style === 'bulk-actions') {
    styleConfigBlock = "\n    // Bulk action reassign targets\n    bulkActions: {\n        reassignTargets: ".concat(JSON.stringify(sc.reassignTargets), "\n    },");
  }

  // Security config block
  var securityConfigBlock = '';
  if (State.securityConfig && State.securityConfig.enabled) {
    var secGroups = (State.securityConfig.swimlaneGroups || []).filter(function(g) { return g.groupId; });
    securityConfigBlock = "\n    // Access control (UI-level swimlane visibility)\n    // Power users see all swimlanes; other users see only the swimlanes their group allows.\n    // NOTE: all rows are still fetched to the browser and filtered client-side. This hides\n    // swimlanes in the UI but is NOT row-level data security; for true confidentiality,\n    // filter by user or group inside the source SQL.\n    security: {\n        enabled: true,\n        powerGroupId: '" + escapeJS(State.securityConfig.powerGroupId || '') + "',\n        powerGroupName: '" + escapeJS(State.securityConfig.powerGroupName || '') + "',\n        swimlaneGroups: " + JSON.stringify(secGroups, null, 8) + "\n    },";
  } else {
    securityConfigBlock = "\n    // Security: disabled (all users see all data)\n    security: { enabled: false },";
  }

  // Build integration block based on mode
  var integrationBlockStr;
  if (State.mode === 'combined') {
    var baseName = escapeJS(State.sourceName) || 'Dashboard';
    integrationBlockStr = "    integration: {\n        contentSource: '" + baseName + "_Content',\n        formsSource: '" + baseName + "_Forms',\n        refreshInterval: 300000\n    },";
  } else {
    integrationBlockStr = "    integration: {\n        source: '" + (escapeJS(State.sourceName) || 'Dashboard') + "',\n        refreshInterval: 300000\n    },";
  }

  // For combined mode, generate separate column sets for content vs forms
  var splitColumnsBlock = '';
  if (State.mode === 'combined' && typeof generateSplitColumnDefinitions === 'function') {
    var split = generateSplitColumnDefinitions();
    splitColumnsBlock = "\n    contentColumns: [\n" + split.contentColumns + "\n    ],\n\n    formsColumns: [\n" + split.formsColumns + "\n    ],\n";
  }

  var ver = (typeof WIZARD_VERSION !== 'undefined') ? WIZARD_VERSION : '3.0.0';
  // Default sort targets a real column: forms have SubmittedDate; content/combined
  // keep the SQL's own ORDER BY (empty field = no client re-sort).
  var defaultSortField = (State.mode === 'forms') ? 'SubmittedDate' : '';
  var _df = (typeof detectDateField === 'function') ? detectDateField() : null;
  var dateFieldCfg = _df ? escapeJS(_df.field) : '';
  var dateLabelCfg = _df ? escapeJS(_df.label) : '';
  return "/**\n * Dashboard Configuration\n * Generated by Dashboard Builder v" + ver + "\n * Style: ".concat(style, "\n * ").concat(new Date().toISOString(), "\n */\n\nconsole.log('[Dashboard v" + ver + "] configuration.js loaded');\n\nvar DashboardConfig = {\n    generatorVersion: '" + ver + "',\n    title: '").concat(escapeJS(State.dashboardTitle) || 'My Dashboard', "',\n    sourceName: '").concat(escapeJS(State.sourceName) || 'Dashboard', "',\n    mode: '").concat(escapeJS(State.mode), "',\n    style: '").concat(escapeJS(style), "',\n    decisionIds: { approve: 1, deny: 2 },\n\n").concat(integrationBlockStr, "\n\n    swimlanes: [\n").concat(swimlaneConfigs, "\n    ],\n\n    columns: [\n").concat(generateColumnDefinitions(), "\n    ],\n").concat(splitColumnsBlock).concat(styleConfigBlock, "\n").concat(securityConfigBlock, "\n\n    // Base URLs for View links. The runtime prepends the appropriate URL\n    // to relative view links based on the dashboard mode.\n    // centralUrl: for forms mode (/central/submissions?...)\n    // contentUrl: for content mode (/#areaId=...&NodeId=...&DocumentId=...)\n    centralUrl: '").concat(escapeJS(originOnly(State.centralUrl)), "',\n    contentUrl: '").concat(escapeJS(originOnly(State.contentUrl)), "',\n\n    ui: {\n        showSearch: true,\n        showFilters: true,\n        rowsPerPage: 25,\n        defaultSort: { field: '" + defaultSortField + "', direction: 'desc' },\n        dateField: '" + dateFieldCfg + "',\n        dateLabel: '" + dateLabelCfg + "'\n    }\n};\n\nconsole.log('[Dashboard v' + DashboardConfig.generatorVersion + '] DashboardConfig created, source: ' + DashboardConfig.sourceName);\n\n// AMD registration for Etrieve RequireJS (loaded as 'template/configuration')\nif (typeof define === 'function' && define.amd) {\n    define('template/configuration', [], function() { return DashboardConfig; });\n}\n// Node.js fallback for local testing\nif (typeof module !== 'undefined') { module.exports = DashboardConfig; }\n").concat(generateWriteIntegrationVars(), "\n");
}
function generateWriteIntegrationVars() {
  var name = safeName(State.dashboardTitle || State.sourceName || 'Dashboard');
  var style = State.selectedStyle || 'simple-status';
  var vars = '';
  if (style === 'claims') {
    vars = "\n// Write-back integrations (on-prem SQL via Hybrid Server)\nvar claimsStatusIntegration = '" + name + "_GetClaims';\nvar claimIntegration = '".concat(name, "_ClaimItem';\nvar unclaimIntegration = '").concat(name, "_UnclaimItem';\n");
  } else if (style === 'committee-voting') {
    vars = "\n// Write-back integrations (on-prem SQL via Hybrid Server)\nvar voteStatusIntegration = '" + name + "_GetDashboard';\nvar castVoteIntegration = '".concat(name, "_CastVote';\nvar finalDecisionIntegration = '").concat(name, "_FinalDecision';\nvar getUserInfoIntegration = '").concat(name, "_GetUserInfo';\n");
  } else if (style === 'workflow-actions') {
    vars = "\n// Workflow Actions: uses Central Flow API directly (cloud-only).\n// No write-back integration needed for approve/deny.\n";
  } else if (style === 'bulk-actions') {
    // Approve/Deny use Central Flow API. Reassign still needs Hybrid Server.
    if (State.styleConfig && State.styleConfig.reassignTargets && State.styleConfig.reassignTargets.length > 0) {
      vars = "\n// Bulk Actions: approve/deny use Central Flow API (cloud-only).\n// Reassign uses Hybrid Server write-back integration.\nvar bulkDecisionIntegration = '".concat(name, "_BulkDecision';\n");
    } else {
      vars = "\n// Bulk Actions: uses Central Flow API directly (cloud-only).\n// No write-back integration needed.\n";
    }
  }
  // Notes integrations (cross-cutting feature, works with any style)
  if (State.notesConfig && State.notesConfig.enabled) {
    if (!vars) vars = '\n// Write-back integrations (on-prem SQL via Hybrid Server)\n';
    vars += "var saveNoteIntegration = '".concat(name, "_SaveNote';\nvar getNotesIntegration = '").concat(name, "_GetNotes';\n");
  }
  return vars;
}
function generateReadme() {
  var lines = [
    '# ' + State.dashboardTitle,
    '',
    'Dashboard Builder v' + WIZARD_VERSION + ' · ' + State.selectedStyle,
    '',
    '## Install the dashboard',
    '',
    'Create each database source in Central under Admin Settings > Sources. Enable custom Get, leave Schema blank and copy the query from the corresponding file.',
    ''
  ];
  sourceSpecs().forEach(function (spec) {
    lines.push('- `' + spec.name + '` from `' + spec.file + '` on ' + spec.connection);
  });
  lines.push(
    '',
    'On a split installation use the connection listed for each source. Grant Get privileges only to the intended users. Attach every source on the form’s Connect tab and leave Run on Load unchecked.',
    '',
    'Create a Classic form and upload `index.html`, `configuration.js` and `viewmodel.js`. The other HTML files are installation references. Grant form access through the appropriate roles. Protect confidential rows in the source itself. Group visibility only filters the interface.',
    '',
    '## Swimlanes',
    ''
  );
  State.swimlanes.forEach(function (sl) {
    lines.push(
      '- ' +
        sl.name +
        ' · ' +
        (sl.filters
          .map(function (f) {
            return (f.sqlAlias || f.fieldName) + ' in ' + f.values.join(', ');
          })
          .join(' and ') || 'All rows')
    );
  });
  if (['workflow-actions', 'bulk-actions'].indexOf(State.selectedStyle) !== -1)
    lines.push(
      '',
      '## Decisions',
      '',
      'Confirm the workflow decision IDs in configuration.js before use. Default Approve is 1 and Deny is 2. Use separate dashboards for workflows with different mappings. Only open tasks can be acted on. Reassignment requests are a log only. A separate process must move the task.'
    );
  if (State.selectedStyle === 'pdf-signatures')
    lines.push(
      '',
      'Print / Save PDF creates a summary of displayed fields. View opens the original form. Select the Signature input when available.'
    );
  if (needsWriteBack()) {
    lines.push(
      '',
      '## Hybrid Server setup',
      '',
      'Back up existing tables. Run `schema.html` in the intended SQL Server database. Create the sources below on that connection. For ADD choose Add on both the source and Connect tabs. For each command containing @ErpId set the Connect personal ID code to ErpId so the service supplies the signed-in ID. Omit ErpId from the browser fields. Map the other parameters as shown. Return the procedure result to the dashboard. Restrict write privileges to the appropriate staff.',
      '',
      '| Source | Action | SQL | Purpose |',
      '|---|---|---|---|'
    );
    generateIntegrationInstructions().forEach(function (i) {
      lines.push('| `' + i.name + '` | ' + i.method + ' | `' + i.sql + '` | ' + i.desc + ' |');
    });
    lines.push(
      '',
      'When combining sources, stored keys use Form: or Document: before the ID. Reconcile historical keys with the original source before migrating them. Single-source dashboards keep existing IDs.'
    );
    if (State.selectedStyle === 'committee-voting')
      lines.push(
        '',
        'Set the Username column of each active Members row to its unique Central ErpId before testing. Restrict the final decision source to chairs. A missing slot disables voting.'
      );
  }
  lines.push(
    '',
    '## Verify',
    '',
    'Compare counts, View destinations, filters and a CSV export against known records. Verify each enabled write on a test record and reload before release.'
  );
  return lines.join('\n');
}

function htmlHead(extraCss) {
  var ver = (typeof WIZARD_VERSION !== 'undefined') ? WIZARD_VERSION : '3.0.0';
  // User-selected brand colors, validated as #rrggbb (fall back to COD green).
  var _c = State.colors || {};
  var _sh = (typeof safeHex === 'function') ? safeHex : function (h, f) { return /^#[0-9a-fA-F]{6}$/.test(h || '') ? h : f; };
  var cPrimary = _sh(_c.primary, '#006341');
  var cPrimaryDark = _sh(_c.primaryDark, '#004d35');
  var cAccent = _sh(_c.accent, '#f4b41a');
  // Notes column CSS (cross-cutting, appended to any style)
  if (State.notesConfig && State.notesConfig.enabled) {
    extraCss = (extraCss || '') + "\n        .note-cell { padding: 4px 8px !important; }\n        .note-input { width: 100%; min-width: 120px; padding: 6px 8px; border: 1px solid transparent; border-radius: 4px; font-size: 0.85rem; background: transparent; transition: border-color 0.2s, background 0.2s; }\n        .note-input:focus { border-color: var(--primary); background: var(--surface); outline: none; box-shadow: 0 0 0 2px rgba(0,0,0,0.08); }\n        .note-input:hover { border-color: #ccc; background: var(--surface-2); }\n        .note-input::placeholder { color: #ccc; font-style: italic; }\n    ";
  }
  // Keep supplemental panels in sync with the header toggle and OS preference.
  extraCss = (extraCss || '') + [
    '',
    '        .action-bar, .personal-stats, .child-row td { background:var(--surface-2); color:var(--text); border-color:var(--border); }',
    '        .stat-value, .personal-stats h6, .signature-display, .modal-content-custom h5 { color:var(--text); }',
    '        .detail-item label, .stat-label { color:var(--muted); }',
    '        .filter-chip:not(.active) { background:var(--surface-3); color:var(--text); }',
    '        .modal-content-custom, .reassign-dropdown, .row-action-menu, .toggle-btn:not(:hover) { background:var(--surface); color:var(--text); border-color:var(--border); }',
    '        .reassign-dropdown a, .row-action-menu a { color:var(--text); }',
    '        .reassign-dropdown a:hover, .row-action-menu a:hover { background:var(--surface-3); }'
  ].join('\n');
  // View gate + diagnostics CSS (cross-cutting, every style)
  extraCss = (extraCss || '') + "\n        /* View gate + diagnostics. Tokens first so both dark paths only swap values. */\n        :root {\n            --blocked-bg:#f1f3f5; --blocked-fg:#5c6570; --blocked-border:#dee2e6;\n            --diag-bg:#fffaf0; --diag-head-bg:#fdf3dd; --diag-head-fg:#8a5a00;\n            --diag-border:#f0c36d; --diag-rule:#f3e6c8; --diag-text:#4a4a4a; --diag-muted:#7d7568;\n            --diag-chip-bg:#f0c36d; --diag-chip-fg:#5d3f00;\n            --diag-btn-bg:#f0c36d; --diag-btn-fg:#5d3f00; --diag-btn-border:#d9a942; --diag-btn-hover:#e8b652;\n            --diag-quiet-border:#dcc9a0; --diag-quiet-hover:#f7edd6;\n        }\n        @media (prefers-color-scheme: dark) {\n            :root:not([data-theme=light]) {\n                --blocked-bg:#242e39; --blocked-fg:#a7b2bd; --blocked-border:#3a4653;\n                --diag-bg:#241f14; --diag-head-bg:#2f2718; --diag-head-fg:#f0c36d;\n                --diag-border:#6b5526; --diag-rule:#3a3120; --diag-text:#dfe4e9; --diag-muted:#a49a86;\n                --diag-chip-bg:#6b5526; --diag-chip-fg:#f7e4b6;\n                --diag-btn-bg:#6b5526; --diag-btn-fg:#f7e4b6; --diag-btn-border:#8a6d31; --diag-btn-hover:#7d6430;\n                --diag-quiet-border:#4d4229; --diag-quiet-hover:#332b1c;\n            }\n        }\n        :root[data-theme=dark] {\n            --blocked-bg:#242e39; --blocked-fg:#a7b2bd; --blocked-border:#3a4653;\n            --diag-bg:#241f14; --diag-head-bg:#2f2718; --diag-head-fg:#f0c36d;\n            --diag-border:#6b5526; --diag-rule:#3a3120; --diag-text:#dfe4e9; --diag-muted:#a49a86;\n            --diag-chip-bg:#6b5526; --diag-chip-fg:#f7e4b6;\n            --diag-btn-bg:#6b5526; --diag-btn-fg:#f7e4b6; --diag-btn-border:#8a6d31; --diag-btn-hover:#7d6430;\n            --diag-quiet-border:#4d4229; --diag-quiet-hover:#332b1c;\n        }\n        .view-btn-blocked { display:inline-flex; align-items:center; gap:6px; padding:5px 10px; border-radius:5px;\n            background:var(--blocked-bg); color:var(--blocked-fg); border:1px solid var(--blocked-border);\n            cursor:not-allowed; font-size:0.82rem; line-height:1.2; white-space:nowrap; }\n        .view-btn-blocked i { opacity:0.7; }\n        .view-btn-blocked .view-why { font-size:0.78rem; }\n        .diag-panel { margin:18px 0 8px; border:1px solid var(--diag-border); border-radius:8px;\n            background:var(--diag-bg); overflow:hidden; box-shadow:0 1px 3px rgba(0,0,0,0.06); }\n        .diag-panel h3 { display:flex; align-items:center; gap:9px; margin:0; padding:11px 14px; cursor:pointer;\n            font-size:0.92rem; font-weight:600; color:var(--diag-head-fg); background:var(--diag-head-bg); }\n        .diag-panel h3 span { flex:1; }\n        .diag-panel h3 .diag-caret { font-size:0.78rem; transition:transform 0.2s; }\n        .diag-panel.collapsed h3 .diag-caret { transform:rotate(-90deg); }\n        .diag-panel.collapsed .diag-body { display:none; }\n        .diag-body { padding:12px 14px 14px; }\n        .diag-help { margin:0 0 10px; font-size:0.82rem; color:var(--diag-muted); }\n        .diag-row { display:flex; gap:10px; align-items:flex-start; padding:7px 0;\n            border-top:1px solid var(--diag-rule); font-size:0.82rem; color:var(--diag-text); }\n        .diag-when { flex:0 0 auto; color:var(--diag-muted); font-variant-numeric:tabular-nums; }\n        .diag-kind { flex:0 0 auto; padding:1px 7px; border-radius:10px; background:var(--diag-chip-bg);\n            color:var(--diag-chip-fg); font-size:0.72rem; font-weight:600; }\n        .diag-msg { flex:1 1 auto; word-break:break-word; }\n        .diag-msg small { color:var(--diag-muted); }\n        .diag-actions { display:flex; gap:8px; margin-top:12px; }\n        .diag-btn { padding:6px 13px; border-radius:5px; border:1px solid var(--diag-btn-border);\n            background:var(--diag-btn-bg); color:var(--diag-btn-fg); font-size:0.82rem; font-weight:600; cursor:pointer; }\n        .diag-btn:hover { background:var(--diag-btn-hover); }\n        .diag-btn-quiet { background:transparent; border-color:var(--diag-quiet-border);\n            color:var(--diag-head-fg); font-weight:500; }\n        .diag-btn-quiet:hover { background:var(--diag-quiet-hover); }\n        @media (max-width: 640px) {\n            .diag-row { flex-direction:column; gap:3px; }\n            .view-btn-blocked { white-space:normal; }\n            .view-btn-blocked .view-why { white-space:normal; }\n        }\n";
  return "<!DOCTYPE html>\n<!-- Generated by Dashboard Builder v" + ver + " on " + new Date().toISOString() + " -->\n<html lang=\"en\">\n<head>\n    <meta charset=\"UTF-8\">\n    <meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\">\n    <title>".concat(escapeHtml(State.dashboardTitle || 'Dashboard'), "</title>\n    <link rel=\"icon\" href=\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' rx='7' fill='%23" + cPrimary.substring(1) + "'/%3E%3C/svg%3E\">\n    <link href=\"https://cdn.jsdelivr.net/npm/bootstrap-icons@1.10.0/font/bootstrap-icons.css\" rel=\"stylesheet\">\n    <style>\n        :root {\n            --primary: " + cPrimary + ";\n            --primary-dark: " + cPrimaryDark + ";\n            --accent: " + cAccent + ";\n        }\n        * { margin: 0; padding: 0; box-sizing: border-box; }\n        body { font-family: 'Segoe UI', sans-serif; background: #f5f7fa; min-height: 100vh; }\n        .header { background: linear-gradient(135deg, var(--primary), var(--primary-dark)); color: white; padding: 20px 30px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }\n        .header h1 { font-size: 1.5rem; }\n        .container { max-width: 1400px; margin: 0 auto; padding: 30px; }\n        .toolbar { display: flex; gap: 15px; margin-bottom: 25px; flex-wrap: wrap; }\n        .search-box { flex: 1; min-width: 250px; position: relative; }\n        .search-box input { width: 100%; padding: 12px 15px 12px 45px; border: 2px solid #e0e0e0; border-radius: 8px; font-size: 1rem; }\n        .search-box i { position: absolute; left: 15px; top: 50%; transform: translateY(-50%); color: #999; }\n        .swimlane { background: white; border-radius: 12px; margin-bottom: 20px; box-shadow: 0 2px 8px rgba(0,0,0,0.08); overflow: hidden; }\n        .swimlane-header { background: #f8f9fa; padding: 15px 20px; cursor: pointer; display: flex; align-items: center; gap: 12px; font-weight: 600; border-bottom: 1px solid #e9ecef; }\n        .swimlane-header:hover { background: #f0f2f5; }\n        .swimlane-header .count { background: var(--primary); color: white; padding: 3px 10px; border-radius: 15px; font-size: 0.85rem; }\n        .swimlane-content { padding: 0; overflow-x: auto; }\n        .swimlane-content.collapsed { display: none; }\n        .data-table { width: 100%; border-collapse: collapse; }\n        .data-table th { background: #f8f9fa; padding: 12px 15px; text-align: left; font-weight: 600; border-bottom: 2px solid #e9ecef; cursor: pointer; user-select: none; white-space: nowrap; }\n        .data-table th:hover { background: #e9ecef; }\n        .data-table th .sort-icon { margin-left: 4px; font-size: 0.75em; opacity: 0.3; }\n        .data-table th .sort-icon.active { opacity: 1; color: var(--primary); }\n        .data-table td { padding: 12px 15px; border-bottom: 1px solid #f0f2f5; }\n        .data-table tr:hover td { background: #fafbfc; }\n        .view-btn { display: inline-flex; align-items: center; gap: 5px; padding: 6px 12px; background: var(--primary); color: white; text-decoration: none; border-radius: 6px; font-size: 0.85rem; border: none; cursor: pointer; }\n        .view-btn:hover { background: var(--primary-dark); }\n        .error-message { text-align: center; padding: 50px; color: #dc3545; }\n        .error-message i { font-size: 3rem; margin-bottom: 15px; }\n        .export-btn { margin-left: auto; padding: 4px 12px; background: var(--accent); color: #000; border: none; border-radius: 4px; cursor: pointer; font-size: 0.8rem; font-weight: 600; }\n        .export-btn:hover { opacity: 0.9; }\n        .btn { display: inline-flex; align-items: center; gap: 5px; padding: 8px 16px; border: none; border-radius: 6px; cursor: pointer; font-size: 0.9rem; font-weight: 500; }\n        .btn-success { background: #28a745; color: white; }\n        .btn-danger { background: #dc3545; color: white; }\n        .btn-info { background: #17a2b8; color: white; }\n        .btn-primary { background: var(--primary); color: white; }\n        .btn-warning { background: #ffc107; color: #000; }\n        .btn-secondary { background: #6c757d; color: white; }\n        .btn-sm { padding: 4px 10px; font-size: 0.8rem; }\n        .btn-outline-primary { background: transparent; color: var(--primary); border: 1px solid var(--primary); }\n        .badge { display: inline-block; padding: 3px 8px; border-radius: 4px; font-size: 0.75rem; font-weight: 600; }\n        .back-btn { background:rgba(255,255,255,0.15); border:1px solid rgba(255,255,255,0.3); color:white; padding:6px 12px; border-radius:6px; cursor:pointer; font-size:0.85rem; display:inline-flex; align-items:center; gap:5px; text-decoration:none; }\n        .back-btn:hover { background:rgba(255,255,255,0.25); }\n        .date-filter { display:flex; align-items:center; gap:6px; }\n        .date-filter label { font-size:0.8rem; color:#666; white-space:nowrap; display:inline-flex; align-items:center; gap:4px; }\n        .date-filter input[type=date] { padding:8px 10px; border:2px solid #e0e0e0; border-radius:8px; font-size:0.85rem; }\n        .summary-chart { background:#fff; border-radius:12px; padding:16px 20px; margin-bottom:20px; box-shadow:0 2px 8px rgba(0,0,0,0.08); }\n        .summary-chart h3 { font-size:0.95rem; color:#333; margin-bottom:12px; display:flex; align-items:center; gap:8px; cursor:pointer; user-select:none; }\n        .summary-chart.collapsed h3 { margin-bottom:0; }\n        .summary-chart.collapsed .chart-body { display:none; }\n        .chart-row { display:flex; align-items:center; gap:10px; margin-bottom:6px; font-size:0.85rem; }\n        .chart-label { width:160px; text-align:right; color:#555; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }\n        .chart-bar-wrap { flex:1; background:#f0f2f5; border-radius:4px; overflow:hidden; }\n        .chart-bar { display:block; height:20px; background:linear-gradient(90deg, var(--primary), var(--primary-dark)); border-radius:4px; min-width:2px; }\n        .chart-val { width:44px; color:#333; font-weight:600; text-align:left; }\n        /* Theming: dark mode, system font, responsive (appended; overrides the light defaults above) */\n        :root { --bg:#f5f7fa; --surface:#ffffff; --surface-2:#f8f9fa; --surface-3:#f0f2f5; --text:#1f2933; --muted:#4e5763; --border:#e9ecef; --border-2:#f0f2f5; --input-bg:#ffffff; --input-border:#e0e0e0; color-scheme:light dark; }\n        @media (prefers-color-scheme: dark) { :root:not([data-theme=light]) { --bg:#0f141a; --surface:#1a2029; --surface-2:#212a34; --surface-3:#2a3540; --text:#eef2f5; --muted:#b6c0ca; --border:#313c48; --border-2:#283039; --input-bg:#212a34; --input-border:#3a4653; } }\n        :root[data-theme=dark] { --bg:#0f141a; --surface:#1a2029; --surface-2:#212a34; --surface-3:#2a3540; --text:#eef2f5; --muted:#b6c0ca; --border:#313c48; --border-2:#283039; --input-bg:#212a34; --input-border:#3a4653; }\n        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background: var(--bg); color: var(--text); }\n        .search-box input { background: var(--input-bg); border-color: var(--input-border); color: var(--text); }\n        .search-box i { color: var(--muted); }\n        .swimlane { background: var(--surface); }\n        .swimlane-header { background: var(--surface-2); border-bottom-color: var(--border); color: var(--text); }\n        .swimlane-header:hover { background: var(--surface-3); }\n        .data-table th { background: var(--surface-2); color: var(--text); border-bottom-color: var(--border); }\n        .data-table th:hover { background: var(--surface-3); }\n        .data-table td { border-bottom-color: var(--border-2); color: var(--text); }\n        .data-table tr:hover td { background: var(--surface-3); }\n        .summary-chart { background: var(--surface); }\n        .summary-chart h3 { color: var(--text); }\n        .chart-label { color: var(--muted); } .chart-val { color: var(--text); } .chart-bar-wrap { background: var(--surface-3); }\n        .date-filter label { color: var(--muted); }\n        .date-filter input[type=date] { background: var(--input-bg); border-color: var(--input-border); color: var(--text); }\n        .theme-toggle { background: rgba(255,255,255,0.15); border: 1px solid rgba(255,255,255,0.3); color:#fff; width:34px; height:30px; border-radius:6px; cursor:pointer; font-size:0.95rem; line-height:1; display:inline-flex; align-items:center; justify-content:center; }\n        .theme-toggle:hover { background: rgba(255,255,255,0.28); }\n        @media (max-width: 768px) { .container { padding:16px; } .header { padding:16px 18px; } .search-box { min-width:100%; } .chart-label { width:90px; } .data-table th, .data-table td { padding:9px 10px; } }\n        ").concat(extraCss || '', "\n    </style>\n</head>");
}
function htmlBody(innerContent) {
  var ver = (typeof WIZARD_VERSION !== 'undefined') ? WIZARD_VERSION : '3.0.0';
  var _df = (typeof detectDateField === 'function') ? detectDateField() : null;
  var dateFilterHtml = _df ? ('<div class="date-filter"><label><i class="bi bi-calendar3"></i> ' + escapeHtml(_df.label) + '</label><input type="date" data-notsaved="true" title="From" oninput="dashboard._dateFrom=this.value; dashboard.applyFilters(); dashboard.render();"><span style="color:#999;">-</span><input type="date" data-notsaved="true" title="To" oninput="dashboard._dateTo=this.value; dashboard.applyFilters(); dashboard.render();"></div>') : '';
  // Optional Pop-out control (wizard "Add a Pop-out button" option). Requests full-screen
  // on the dashboard; if the host iframe blocks full-screen, falls back to opening in a new window.
  var popOutHtml = (typeof State !== 'undefined' && State.includePopOut !== false) ? '<button id="popOutBtn" class="btn btn-secondary btn-sm" title="Open the dashboard full-screen" onclick="try{var el=document.documentElement;if(document.fullscreenElement){(document.exitFullscreen||document.webkitExitFullscreen).call(document);}else{var rf=el.requestFullscreen||el.webkitRequestFullscreen;var p=rf&&rf.call(el);if(p&&p.catch){p.catch(function(){window.open(location.href,\'_blank\');});}else if(!rf){window.open(location.href,\'_blank\');}}}catch(e){window.open(location.href,\'_blank\');}"><i class="bi bi-arrows-fullscreen"></i> Pop out</button>' : '';
  return "\n<body>\n    <script>(function(){try{var t=localStorage.getItem('dashTheme');if(t){document.documentElement.setAttribute('data-theme',t);}}catch(e){}})();</script>\n    <div class=\"loading\" style=\"display:none;position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(255,255,255,0.7);z-index:9999;justify-content:center;align-items:center;\">\n        <div style=\"text-align:center;\"><div style=\"width:40px;height:40px;border:4px solid #e9ecef;border-top-color:var(--primary);border-radius:50%;animation:spin 0.8s linear infinite;margin:0 auto 10px;\"></div><span>Loading...</span></div>\n    </div>\n    <style>@keyframes spin { to { transform: rotate(360deg); } } .toast-notification { position:fixed;bottom:20px;right:20px;background:#333;color:white;padding:12px 24px;border-radius:8px;font-size:0.9rem;opacity:0;transition:opacity 0.3s;z-index:9999; } .toast-notification.show { opacity:1; } .toast-success { background:#28a745; } .toast-error { background:#dc3545; }</style>\n    <div class=\"header\">\n        <div style=\"display:flex;justify-content:space-between;align-items:center;\">\n            <div style=\"display:flex;align-items:center;gap:12px;\"><button class=\"back-btn\" onclick=\"window.history.back()\" title=\"Go back\"><i class=\"bi bi-arrow-left\"></i> Back</button><h1><i class=\"bi bi-grid-3x3-gap\"></i> ".concat(escapeHtml(State.dashboardTitle || 'Dashboard'), "</h1></div>\n            <div style=\"display:flex;align-items:center;gap:10px;\"><button type=\"button\" class=\"theme-toggle\" aria-label=\"Toggle light / dark\" title=\"Toggle light / dark\" onclick=\"var h=document.documentElement;var c=h.getAttribute('data-theme');var n=c==='dark'?'light':(c==='light'?'dark':((window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches)?'light':'dark'));h.setAttribute('data-theme',n);try{localStorage.setItem('dashTheme',n);}catch(e){}\"><i class=\"bi bi-circle-half\"></i></button><span style=\"font-size:0.75rem;opacity:0.6;\">v" + ver + "</span></div>\n        </div>\n    </div>\n    <div class=\"container\">\n        <div class=\"toolbar\">\n            <div class=\"search-box\">\n                <i class=\"bi bi-search\"></i>\n                <input type=\"text\" placeholder=\"Search...\" data-notsaved=\"true\" oninput=\"dashboard.searchTerm = this.value; dashboard.applyFilters(); dashboard.render();\">\n            </div>\n            " + dateFilterHtml + "<button id=\"refreshBtn\" class=\"btn btn-primary btn-sm\" onclick=\"dashboard.loadData()\" title=\"Refresh data\"><i class=\"bi bi-arrow-clockwise\"></i> Refresh</button>" + popOutHtml + "\n        </div>\n        <div id=\"dashboardChart\" class=\"summary-chart collapsed\" style=\"display:none;\"></div>\n        ").concat(innerContent, "\n    </div>\n    <!-- JS loaded via Etrieve RequireJS: template/configuration, template/viewmodel -->\n    <!-- Do NOT add manual script-src tags; they 404 in Etrieve Cloud. -->\n</body>\n</html>");
}
function generateHTML_simple() {
  return htmlHead('') + htmlBody("<div id=\"dashboardContent\"><p style=\"text-align:center;padding:50px;color:#666;\">Loading...</p></div>");
}
function generateHTML_expandable() {
  var extraCss = "\n        .toggle-btn { width: 28px; height: 28px; border: 2px solid var(--primary); background: white; color: var(--primary); border-radius: 4px; cursor: pointer; font-weight: 700; font-size: 1rem; display: inline-flex; align-items: center; justify-content: center; }\n        .toggle-btn:hover { background: var(--primary); color: white; }\n        .child-row td { background: #f8f9fa; border-left: 4px solid var(--primary); }\n        .detail-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px; padding: 15px; }\n        .detail-item label { display: block; font-size: 0.75rem; color: #888; font-weight: 600; text-transform: uppercase; margin-bottom: 2px; }\n        .detail-item span { font-size: 0.9rem; }\n        .separator-bar td { height: 3px; background: linear-gradient(90deg, var(--primary) 0%, var(--primary-dark) 50%, #e0e0e0 100%); padding: 0; }\n        .signature-display { font-family: 'Brush Script MT', cursive; font-size: 1.5rem; color: #333; padding: 5px; border-bottom: 1px solid #999; display: inline-block; }\n    ";
  return htmlHead(extraCss) + htmlBody("<div id=\"dashboardContent\"><p style=\"text-align:center;padding:50px;color:#666;\">Loading...</p></div>");
}
function generateHTML_alphaSplit() {
  return htmlHead('') + htmlBody("<div id=\"dashboardContent\"><p style=\"text-align:center;padding:50px;color:#666;\">Loading...</p></div>");
}
function generateHTML_claims() {
  var extraCss = "\n        .personal-stats { background: #f8f9fa; border-left: 4px solid var(--primary); border-radius: 8px; padding: 15px 20px; margin-bottom: 20px; }\n        .personal-stats h6 { color: var(--primary); font-weight: 700; margin-bottom: 10px; }\n        .stat-row { display: flex; gap: 30px; }\n        .stat-item { text-align: center; }\n        .stat-value { font-size: 1.5rem; font-weight: 700; color: var(--primary); }\n        .stat-label { font-size: 0.8rem; color: #888; }\n        .action-bar { background: #f8f9fa; border: 1px solid #dee2e6; border-radius: 8px; padding: 15px 20px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; }\n        .action-bar-left, .action-bar-right { display: flex; align-items: center; gap: 10px; }\n        .quick-filters { display: flex; gap: 8px; flex-wrap: wrap; }\n        .filter-chip { padding: 6px 14px; background: #e9ecef; border-radius: 20px; cursor: pointer; font-size: 0.85rem; transition: all 0.2s; }\n        .filter-chip.active { background: var(--primary); color: white; }\n        .filter-chip:hover { opacity: 0.85; }\n        .btn-claim { padding: 8px 16px; background: var(--primary); color: white; border: none; border-radius: 6px; cursor: pointer; font-weight: 500; }\n        .btn-unclaim { padding: 8px 16px; background: #6c757d; color: white; border: none; border-radius: 6px; cursor: pointer; font-weight: 500; }\n        .badge-claimed { display: inline-block; padding: 4px 10px; background: #d4edda; color: #155724; border-radius: 4px; font-size: 0.8rem; }\n        .badge-unclaimed { display: inline-block; padding: 4px 10px; background: #f8d7da; color: #721c24; border-radius: 4px; font-size: 0.8rem; }\n        .age-badge { display: inline-block; padding: 3px 8px; border-radius: 10px; font-size: 0.75rem; font-weight: 600; }\n        .age-badge-normal { background: #d4edda; color: #155724; }\n        .age-badge-warning { background: #fff3cd; color: #856404; }\n        .age-badge-critical { background: #f8d7da; color: #721c24; }\n        .row-checkbox { cursor: pointer; }\n    ";
  return htmlHead(extraCss) + htmlBody("<div id=\"dashboardContent\"><p style=\"text-align:center;padding:50px;color:#666;\">Loading...</p></div>");
}
function generateHTML_workflow() {
  var extraCss = "\n        .action-btn { padding: 4px 8px; font-size: 0.8rem; margin: 0 2px; border-radius: 4px; border: none; cursor: pointer; color: white; }\n        .confirmation-modal { display: none; position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); z-index: 1000; justify-content: center; align-items: center; }\n        .confirmation-modal.show { display: flex; }\n        .modal-content-custom { background: white; border-radius: 8px; padding: 25px; max-width: 500px; width: 90%; box-shadow: 0 10px 30px rgba(0,0,0,0.2); }\n        .modal-content-custom h5 { color: var(--primary); margin-bottom: 15px; }\n        .modal-actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 20px; }\n    ";
  return htmlHead(extraCss) + htmlBody("<div id=\"dashboardContent\"><p style=\"text-align:center;padding:50px;color:#666;\">Loading...</p></div>");
}
function generateHTML_survey() {
  var extraCss = "\n        .survey-stats-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 20px; margin-bottom: 25px; }\n        .survey-stat-card { background: var(--surface); color: var(--text); border-radius: 12px; padding: 20px; text-align: center; box-shadow: 0 2px 8px rgba(0,0,0,0.08); border-left: 4px solid var(--primary); }\n        .survey-stat-card h3 { color: var(--text); margin-bottom: 5px; }\n        .survey-stat-card small { color: var(--muted); }\n        .action-bar { background: #f8f9fa; border: 1px solid #dee2e6; border-radius: 8px; padding: 15px 20px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; }\n        .action-bar-left { display: flex; align-items: center; gap: 10px; }\n        .survey-cards-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 15px; }\n        .survey-response-card { background: var(--surface); color: var(--text); border-radius: 8px; padding: 15px; box-shadow: 0 2px 6px rgba(0,0,0,0.06); }\n    ";
  return htmlHead(extraCss) + htmlBody("<div id=\"dashboardContent\"><p style=\"text-align:center;padding:50px;color:#666;\">Loading...</p></div>");
}
function generateHTML_voting() {
  var extraCss = "\n        .voting-user-bar { background: linear-gradient(135deg, var(--primary), var(--primary-dark)); color: white; padding: 12px 20px; border-radius: 8px; margin-bottom: 15px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; }\n        .vote-btn { width: 32px; height: 32px; border: none; border-radius: 6px; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; margin: 0 2px; font-size: 1rem; transition: transform 0.1s, box-shadow 0.1s; }\n        .vote-btn:hover { transform: translateY(-2px); box-shadow: 0 4px 8px rgba(0,0,0,0.2); }\n        .vote-approve { background: #28a745; color: white; }\n        .vote-deny { background: #dc3545; color: white; }\n        .vote-info { background: #ffc107; color: #000; }\n        .toast-notification { position: fixed; bottom: 20px; right: 20px; background: #333; color: white; padding: 12px 24px; border-radius: 8px; font-size: 0.9rem; opacity: 0; transition: opacity 0.3s; z-index: 9999; }\n        .toast-notification.show { opacity: 1; }\n    ";
  return htmlHead(extraCss) + htmlBody("<div id=\"dashboardContent\"><p style=\"text-align:center;padding:50px;color:#666;\">Loading...</p></div>");
}
function generateHTML_cards() {
  var extraCss = "\n        .cards-metrics-row { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px; margin-bottom: 25px; }\n        .cards-metric-card { background: var(--surface); color: var(--text); border-radius: 12px; padding: 20px; box-shadow: 0 2px 8px rgba(0,0,0,0.08); border: 1px solid var(--border); }\n        .cards-metric-card h6 { color: var(--muted); font-size: 0.8rem; text-transform: uppercase; margin-bottom: 10px; }\n        .cards-status-list { font-size: 0.85rem; }\n        .cards-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 15px; }\n        .item-card { background: var(--surface); color: var(--text); border-radius: 12px; box-shadow: 0 2px 8px rgba(0,0,0,0.08); border: 1px solid var(--border); overflow: hidden; transition: transform 0.2s, box-shadow 0.2s; }\n        .item-card:hover { transform: translateY(-2px); box-shadow: 0 6px 20px rgba(0,0,0,0.12); }\n        .item-card-header { display: flex; justify-content: space-between; align-items: flex-start; padding: 15px; border-bottom: 1px solid var(--border-2); }\n        .item-card-title { font-weight: 600; font-size: 0.95rem; }\n        .item-card-meta { font-size: 0.75rem; color: var(--muted); margin-top: 3px; }\n        .status-badge { display: inline-block; padding: 4px 10px; border-radius: 20px; font-size: 0.75rem; font-weight: 600; }\n        .item-card-body { padding: 15px; }\n    ";
  return htmlHead(extraCss) + htmlBody("<div id=\"dashboardContent\"><p style=\"text-align:center;padding:50px;color:#666;\">Loading...</p></div>");
}
function generateHTML_bulkActions() {
  var extraCss = "\n        .action-bar { background: #f8f9fa; border: 1px solid #dee2e6; border-radius: 8px; padding: 15px 20px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; }\n        .action-bar-left, .action-bar-right { display: flex; align-items: center; gap: 10px; }\n        .reassign-wrapper { position: relative; }\n        .reassign-dropdown { position: absolute; top: 100%; left: 0; background: white; border: 1px solid #dee2e6; border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.15); z-index: 100; min-width: 180px; }\n        .reassign-dropdown a { display: block; padding: 10px 15px; cursor: pointer; font-size: 0.9rem; color: #333; text-decoration: none; }\n        .reassign-dropdown a:hover { background: #f0f2f5; }\n        .row-action-dropdown { position: relative; display: inline-block; }\n        .row-action-menu { display: none; position: absolute; right: 0; top: 100%; background: white; border: 1px solid #dee2e6; border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.15); z-index: 100; min-width: 160px; }\n        .row-action-menu.show { display: block; }\n        .row-action-menu a { display: block; padding: 10px 15px; cursor: pointer; font-size: 0.85rem; color: #333; text-decoration: none; }\n        .row-action-menu a:hover { background: #f0f2f5; }\n        .bulk-cb { cursor: pointer; }\n    ";
  return htmlHead(extraCss) + htmlBody("<div id=\"dashboardContent\"><p style=\"text-align:center;padding:50px;color:#666;\">Loading...</p></div>");
}
function vmPreamble() {
  var ver = (typeof WIZARD_VERSION !== 'undefined') ? WIZARD_VERSION : '3.0.0';
  return "/**\n * Dashboard ViewModel\n * Generated by Dashboard Builder v" + ver + "\n * Style: ".concat(State.selectedStyle || 'simple-status', "\n * ").concat(new Date().toISOString(), "\n *\n * Loaded by Etrieve RequireJS as 'template/viewmodel'.\n * Dependencies: integration (Etrieve data layer), user (current user info),\n *               template/configuration (dashboard config with source names).\n */\n\n// All code runs in global scope; define() at the bottom registers for RequireJS.\n\n");
}
// Keep emitted functions readable here. These bodies run only in downloaded
// dashboards, with access to their own DashboardViewModel and AMD host.
function runtimeSource(fn) {
    var text = fn.toString();
    return '\n' + text.slice(text.indexOf('{') + 1, text.lastIndexOf('}')) + '\n';
}
function noteCells() {
  function _noteInput(row) {
    var id = recordKey(row);
    return (
      '<input type="text" class="note-input" data-notsaved="true" maxlength="2000" aria-label="Note" ' +
      (id ? '' : 'disabled ') +
      'value="' +
      _esc(row._note || '') +
      '" data-item-id="' +
      _esc(id) +
      '" ' +
      'onblur="dashboard.saveNote(this.dataset.itemId,this.value)" ' +
      'onkeydown="if(event.key===\'Enter\'){event.preventDefault();this.blur();}" placeholder="Add note...">'
    );
  }
  function _cell(row, col) {
    return col.type === 'notes'
      ? '<td class="note-cell">' + _noteInput(row) + '</td>'
      : '<td>' + _esc(row[col.field]) + '</td>';
  }
}
function dashboardDataRuntime() {
  function recordKey(row) {
    var id = row.RecordType === 'Document' ? row.DocumentID : row.FormID;
    if (id == null || id === '') return '';
    return (DashboardConfig.mode === 'combined' ? row.RecordType + ':' : '') + String(id);
  }
  function matchesLane(row, lane) {
    return (lane.filters || []).every(function (f) {
      return f.values.some(function (v) {
        return String(v) === String(row[f.field]);
      });
    });
  }
  function sourceRows(name, params) {
    return Promise.resolve()
      .then(function () {
        if (!name || !window.integration || !integration.all) throw Error('Missing Get source ' + name);
        return params === undefined ? integration.all(name) : integration.all(name, params);
      })
      .then(function (rows) {
        if (!Array.isArray(rows)) throw Error('Unexpected response from ' + name);
        return rows;
      });
  }
  function saveRecord(name, params) {
    return Promise.resolve()
      .then(function () {
        if (!name || !window.integration || !integration.add) throw Error('Missing Add action for ' + name);
        if (!DashboardConfig.currentUser) throw Error('Current user could not be determined.');
        return integration.add(name, params);
      })
      .then(function (data) {
        var result = Array.isArray(data) ? data[0] : data;
        if (result && result.response !== undefined) result = result.response;
        if (typeof result === 'string') result = JSON.parse(result);
        if (!result || result.success !== true)
          throw Error(
            (result && (result.error || result.message)) || 'Write not confirmed. Reload to verify.'
          );
        return result;
      });
  }
  function allowedLanes(cfg) {
    var sec = cfg.security || {};
    if (!sec.enabled) return cfg.swimlanes;
    function member(id) {
      if (!id || !window.user || typeof user.hasGroupOrRole !== 'function') return false;
      try {
        return user.hasGroupOrRole(id) === true;
      } catch (e) {
        return false;
      }
    }
    if (member(sec.powerGroupId)) return cfg.swimlanes;
    return cfg.swimlanes.filter(function (lane) {
      return (sec.swimlaneGroups || []).some(function (g) {
        return g.swimlaneName === lane.name && member(g.groupId);
      });
    });
  }
  function dashboardRows(name, type, base) {
    base = String(base || '')
      .replace(/\/+$/, '')
      .replace(/\/central$/i, '');
    if (base && base.indexOf('://') === -1) base = 'https://' + base;
    return sourceRows(name).then(function (rows) {
      return rows.map(function (raw) {
        var row = Object.assign({}, raw, { RecordType: type });
        if (row.url && row.url.charAt(0) === '/' && base) row.url = base + row.url;
        return row;
      });
    });
  }
  DashboardViewModel.prototype.loadData = function () {
    var self = this,
      cfg = DashboardConfig,
      sources = cfg.integration;
    var request = (self._request = {});
    var lanes = allowedLanes(cfg);
    var restricted = cfg.security && cfg.security.enabled;
    self.config = Object.assign({}, cfg, { swimlanes: lanes });
    self.selectedItems = [];
    function clear(message) {
      self.data = [];
      self.filteredData = [];
      self.memberSlot = null;
      self.showError(message);
      _renderSummaryChart(self);
    }
    if (restricted && !lanes.length) {
      clear('Access Denied. Contact your supervisor for access.');
      return;
    }
    var reads = [];
    if (cfg.mode !== 'forms')
      reads.push(
        dashboardRows(sources.contentSource || sources.source, 'Document', cfg.contentUrl || cfg.baseUrl)
      );
    if (cfg.mode !== 'content')
      reads.push(dashboardRows(sources.formsSource || sources.source, 'Form', cfg.centralUrl || cfg.baseUrl));
    return Promise.all(reads)
      .then(function (groups) {
        if (request !== self._request) return;
        var rows = [].concat.apply([], groups);
        var keys = Object.create(null);
        rows.forEach(function (row) {
          Object.keys(row).forEach(function (k) {
            keys[k.toLowerCase()] = k;
          });
        });
        lanes.forEach(function (lane) {
          (lane.filters || []).forEach(function (f) {
            var key = String(f.field).toLowerCase();
            var alias = {
              'current workflow step': 'CurrentStepName',
              'form status': 'FormStatus',
              'document type': 'DocumentType',
              'record type': 'RecordType'
            }[key];
            if (keys[key]) f.field = keys[key];
            else if (alias && keys[alias.toLowerCase()]) f.field = alias;
            else if (rows.length)
              _dashLog('Filter', 'Missing source column: ' + f.field, 'Lane: ' + lane.name);
          });
        });
        if (restricted)
          rows = rows.filter(function (row) {
            return lanes.some(function (lane) {
              return matchesLane(row, lane);
            });
          });
        var aux = [];
        if (self.readClaims) aux.push(self.readClaims(rows));
        if (self.readVotes) aux.push(self.readVotes(rows, request));
        if (self.readNotes) aux.push(self.readNotes(rows));
        return Promise.all(aux).then(function () {
          if (request !== self._request) return;
          self.data = rows;
          self.applyFilters();
          self.render();
        });
      })
      .catch(function (error) {
        if (request !== self._request) return;
        clear('Unable to load data. Please try again.');
        _dashLog('Data load', 'Check the configured sources.', error);
      });
  };
}
function dashboardNotesRuntime() {
  DashboardViewModel.prototype.readNotes = function (rows) {
    return sourceRows(getNotesIntegration).then(function (notes) {
      var map = Object.create(null);
      notes.forEach(function (n) {
        map[String(n.ItemID)] = n.NoteText || '';
      });
      rows.forEach(function (row) {
        row._note = map[recordKey(row)] || '';
      });
    });
  };
  DashboardViewModel.prototype.saveNote = function (key, text) {
    key = String(key);
    var self = this,
      row = self.data.find(function (r) {
        return recordKey(r) === key;
      });
    if (!key || !row || (row._note === text && !(self.noteSaves && self.noteSaves[key]))) return;
    self.noteSaves = self.noteSaves || Object.create(null);
    var previous = self.noteSaves[key] || Promise.resolve();
    var current = previous
      .then(function () {
        return saveRecord(saveNoteIntegration, { ItemID: key, NoteText: text });
      })
      .then(function () {
        self.data.forEach(function (r) {
          if (recordKey(r) === key) r._note = text;
        });
        showToast('Note saved.', 'success');
      })
      .catch(function (error) {
        showToast('Note not confirmed. ' + error.message, 'error');
      });
    self.noteSaves[key] = current;
    current.then(function () {
      if (self.noteSaves[key] === current) delete self.noteSaves[key];
    });
    return current;
  };
}

function decisionRuntime() {
  function _getDecisionId(action) {
    var key = String(action || '').toLowerCase();
    var ids = DashboardConfig.decisionIds || {};
    if (key !== 'approve' && key !== 'deny') return null;
    if (ids.approve === ids.deny || !Number.isInteger(ids[key]) || ids[key] < 1) return null;
    return ids[key];
  }
  function activeTask(row) {
    return row.RecordType === 'Form' && row.FormStatus === 'In Progress' && row.TaskID
      ? String(row.TaskID)
      : '';
  }
  var pendingTasks = new Set();
  function decide(task, action) {
    var id = _getDecisionId(action);
    if (
      !id ||
      !task ||
      pendingTasks.has(task) ||
      !dashboard.filteredData.some(function (r) {
        return activeTask(r) === task;
      })
    )
      return Promise.reject(Error('Invalid decision or task no longer available.'));
    pendingTasks.add(task);
    var base = window.location.origin + '/flow/api/WorkQueue/';
    var payload = { TaskID: task, DecisionOptionID: id, ActorFilterValue: null, UDRDecision: null };
    return _flowApiRequest('POST', base + 'Lock?taskId=' + encodeURIComponent(task), payload)
      .then(function (lock) {
        if (!lock || lock.IsLockedByCurrentUser !== true) throw Error('Task lock failed.');
        return _flowApiRequest('PUT', base + 'PutWorkQueue', payload);
      })
      .then(function (result) {
        if (result === false || (result && (result.success === false || result.Success === false)))
          throw Error('Decision rejected.');
        dashboard.data.forEach(function (row) {
          if (activeTask(row) === task) row.TaskID = null;
        });
      })
      .finally(function () {
        pendingTasks.delete(task);
      });
  }
}
function workflowRuntime() {
  var pendingAction = null;
  function showConfirmationModal(action, id, task) {
    if (!_getDecisionId(action) || !task) return;
    pendingAction = { action: action, task: task };
    document.getElementById('modalTitle').textContent = 'Confirm ' + action;
    document.getElementById('modalMessage').textContent = action + ' form ' + id + '?';
    document.getElementById('confirmationModal').classList.add('show');
  }
  function hideConfirmationModal() {
    pendingAction = null;
    document.getElementById('confirmationModal').classList.remove('show');
  }
  function confirmAction() {
    var item = pendingAction;
    hideConfirmationModal();
    if (!item) return;
    return decide(item.task, item.action)
      .then(function () {
        showToast(item.action + ' submitted.', 'success');
        dashboard.render();
        _refreshDashboard(500);
      })
      .catch(function (e) {
        showToast(e.message, 'error');
      });
  }
}

function bulkRuntime() {
  // One form may have different open tasks in simultaneous steps. Two lanes can
  // also show the same task. Keep those cases distinct even for read-only rows.
  function selectionKey(id, task) {
    return id ? JSON.stringify([String(id), String(task || '')]) : '';
  }
  function boxKey(c) { return selectionKey(c.dataset.id, c.dataset.taskid); }
  DashboardViewModel.prototype.updateSelection = function (changed) {
    var self = this,
      keys = new Set();
    document.querySelectorAll('.bulk-cb').forEach(function (c) {
      var key = boxKey(c);
      if (changed && key && key === boxKey(changed)) c.checked = changed.checked;
      if (key && c.checked) keys.add(key);
    });
    self.selectedItems = self.filteredData.filter(function (row) {
      var id = selectionKey(recordKey(row), activeTask(row));
      if (!id || !keys.has(id)) return false;
      keys.delete(id);
      return true;
    });
    document.querySelectorAll('.action-bar .btn').forEach(function (b) {
      if (/\(\d+\)/.test(b.textContent)) {
        b.textContent = b.textContent.replace(/\(\d+\)/, '(' + self.selectedItems.length + ')');
        b.disabled = !self.selectedItems.length || !!self.busy;
      }
    });
  };
  DashboardViewModel.prototype.toggleAllBulk = function (cb) {
    var ids = new Set(
      Array.from(cb.closest('table').querySelectorAll('.bulk-cb'), boxKey).filter(Boolean)
    );
    document.querySelectorAll('.bulk-cb').forEach(function (c) {
      if (ids.has(boxKey(c))) c.checked = cb.checked;
    });
    this.updateSelection();
  };
  DashboardViewModel.prototype.bulkAction = function (action, oneTask) {
    if (this.busy || !_getDecisionId(action)) return;
    this.updateSelection();
    var selected = oneTask
      ? this.filteredData.filter(function (row) {
          return activeTask(row) === oneTask;
        })
      : this.selectedItems;
    var tasks = new Map();
    selected.forEach(function (row) {
      var t = activeTask(row);
      if (t) tasks.set(t, row);
    });
    var skipped = selected.length - tasks.size;
    if (!tasks.size) {
      showToast('No open tasks selected.', 'warning');
      return;
    }
    var ids = Array.from(tasks.values(), recordKey);
    if (
      !window.confirm(
        'Confirm ' +
          action +
          ' for ' +
          tasks.size +
          ' open task(s)?\nForms: ' +
          ids.join(', ') +
          (skipped ? '\nSkipped: ' + skipped : '')
      )
    )
      return;
    var self = this;
    self.busy = true;
    return Promise.all(
      Array.from(tasks.keys(), function (t) {
        return decide(t, action).then(
          function () {
            return null;
          },
          function (e) {
            return recordKey(tasks.get(t)) + ' (' + e.message + ')';
          }
        );
      })
    ).then(function (outcomes) {
      self.busy = false;
      var failed = outcomes.filter(Boolean);
      var report =
        tasks.size -
        failed.length +
        ' of ' +
        selected.length +
        ' submitted. Skipped ' +
        skipped +
        '. Failed ' +
        failed.length +
        '.';
      if (failed.length) _dashLog('Bulk decision', report, failed.join(', '));
      showToast(
        report + (failed.length ? ' ' + failed.join(', ') : ''),
        failed.length || skipped ? 'warning' : 'success'
      );
      self.render();
      _refreshDashboard(600);
    });
  };
  DashboardViewModel.prototype.quickAction = function (task, action) {
    if (task) return this.bulkAction(action, task);
  };
  DashboardViewModel.prototype.bulkReassign = function (target) {
    this.updateSelection();
    var menu = document.getElementById('reassignMenu');
    if (menu) menu.style.display = 'none';
    var ids = Array.from(new Set(this.selectedItems.filter(activeTask).map(recordKey)));
    if (!ids.length || this.reassignTargets.indexOf(target) < 0) {
      showToast('Select open tasks and a destination.', 'warning');
      return;
    }
    if (
      !window.confirm(
        'Record a request for ' + target + ' for ' + ids.join(', ') + '? This does not move a task.'
      )
    )
      return;
    return saveRecord(bulkDecisionIntegration, {
      FormIDs: ids.join(','),
      Decision: 'Reassign',
      ReassignTarget: target,
      Comment: ''
    })
      .then(function () {
        showToast('Request recorded for ' + ids.length + ' form(s). Transfer pending.', 'success');
      })
      .catch(function (e) {
        showToast(e.message, 'error');
      });
  };
  DashboardViewModel.prototype.exportSelected = function () {
    this.updateSelection();
    if (!this.selectedItems.length) return showToast('Select items first.', 'warning');
    downloadRows(this.selectedItems, 'selected_export.csv');
  };
  function toggleReassignMenu() {
    var el = document.getElementById('reassignMenu');
    el.style.display = el.style.display === 'none' ? 'block' : 'none';
  }
  function toggleRowMenu(btn) {
    var open = btn.nextElementSibling.classList.contains('show');
    document.querySelectorAll('.row-action-menu.show').forEach(function (m) {
      m.classList.remove('show');
    });
    if (!open) btn.nextElementSibling.classList.add('show');
  }
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.row-action-dropdown'))
      document.querySelectorAll('.row-action-menu.show').forEach(function (m) {
        m.classList.remove('show');
      });
  });
}

function exportRuntime() {
  function downloadRows(rows, filename) {
    var fields = [],
      labels = new Set(),
      names = new Set();
    var config = dashboard.config;
    config.columns.concat(dashboard.detailFields || []).forEach(function (col) {
      if (names.has(col.field)) return;
      names.add(col.field);
      var label = String(col.label || col.field),
        base = label,
        i = 2;
      while (labels.has(label.toLowerCase())) label = base + ' ' + i++;
      labels.add(label.toLowerCase());
      fields.push({ field: col.field, label: label });
    });
    function quote(value) {
      var v = value == null ? '' : String(value);
      if (typeof value === 'string' && /^\s*[=+\-@]/.test(v)) v = "'" + v;
      return '"' + v.replace(/"/g, '""') + '"';
    }
    var csv = [
      fields
        .map(function (c) {
          return quote(c.label);
        })
        .join(',')
    ];
    rows.forEach(function (r) {
      csv.push(
        fields
          .map(function (c) {
            return quote(r[c.field]);
          })
          .join(',')
      );
    });
    var link = document.createElement('a');
    link.download = filename;
    link.href = URL.createObjectURL(new Blob([csv.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
    link.click();
    setTimeout(function () {
      URL.revokeObjectURL(link.href);
    }, 1500);
  }
  function exportSwimlane(btn) {
    var lane = btn.closest('.swimlane');
    var index = Array.from(document.querySelectorAll('#dashboardContent .swimlane')).indexOf(lane);
    var spec = dashboard.config.swimlanes[index];
    if (spec) downloadRows(dashboard.getRowsForSwimlane(spec), 'export.csv');
  }
}
function printRuntime() {
  function printSummary(index) {
    var row = dashboard.filteredData[index];
    if (!row) return;
    var win = window.open('', '_blank');
    if (!win) {
      showToast('Allow pop-ups to print the summary.', 'warning');
      return;
    }
    var doc = win.document,
      seen = new Set();
    doc.title = DashboardConfig.title + ' • ' + recordKey(row);
    var title = doc.createElement('h1');
    title.textContent = doc.title;
    doc.body.appendChild(title);
    var list = doc.createElement('dl');
    doc.body.appendChild(list);
    dashboard.config.columns
      .concat(dashboard.detailFields || [], [{ field: 'Signature', label: 'Signature' }])
      .forEach(function (c) {
        if (seen.has(c.field)) return;
        seen.add(c.field);
        var key = doc.createElement('dt'),
          val = doc.createElement('dd');
        key.textContent = c.label;
        key.style.fontWeight = 'bold';
        val.textContent = row[c.field] == null || row[c.field] === '' ? 'Unavailable' : String(row[c.field]);
        val.style.whiteSpace = 'pre-wrap';
        val.style.overflowWrap = 'anywhere';
        list.appendChild(key);
        list.appendChild(val);
      });
    win.focus();
    win.print();
  }
}

function vmBaseClass() {
  var ver = WIZARD_VERSION;
  var notesEnabled = State.notesConfig && State.notesConfig.enabled;
  var notesBlock = notesEnabled ? runtimeSource(dashboardNotesRuntime) : '';

  // Cell renderer function (always present; notes-enabled version renders editable inputs)
  var cellBlock = "\n// Cell renderer\nfunction _cell(row, col) {\n    var val = row[col.field];\n    return '<td>' + _esc(val != null ? val : '') + '</td>';\n}\n";

  if (notesEnabled) {
    cellBlock = runtimeSource(noteCells);
  }

  // Date-range filter: a _parseDate helper + an applyFilters wrapper that post-filters
  // filteredData by [_dateFrom, _dateTo] on config.ui.dateField. Appended after the class
  // so the wrapper captures the real applyFilters method.
  var dateBlock = "\n// ===== DATE-RANGE FILTER =====\nfunction _parseDate(v) {\n    if (v == null || v === '') return null;\n    var s = String(v).trim();\n    var iso = /^(\\d{4})-(\\d{1,2})-(\\d{1,2})(?:[T ]\\d{1,2}:\\d{2}.*)?$/.exec(s);\n    var us = /^(\\d{1,2})\\/(\\d{1,2})\\/(\\d{4})(?:[T ]\\d{1,2}:\\d{2}.*)?$/.exec(s);\n    if (iso || us) {\n        var y = +(iso ? iso[1] : us[3]), m = +(iso ? iso[2] : us[1]), d = +(iso ? iso[3] : us[2]);\n        var t = new Date(Date.UTC(y, m-1, d));\n        return t.getUTCFullYear() === y && t.getUTCMonth() === m-1 && t.getUTCDate() === d ? t.getTime() : null;\n    }\n    if (/^\\d{4}-|^\\d{1,2}\\/|^\\d+$/.test(s)) return null;\n    var date = new Date(s);\n    return isNaN(date.getTime()) ? null : Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());\n}\n(function(){\n    if (typeof DashboardViewModel === 'undefined') return;\n    var _origAF = DashboardViewModel.prototype.applyFilters;\n    DashboardViewModel.prototype.applyFilters = function(){\n        _origAF.call(this);\n        if (this._dateField && (this._dateFrom || this._dateTo)) {\n            var fromT = this._dateFrom ? _parseDate(this._dateFrom) : null;\n            var toT = this._dateTo ? _parseDate(this._dateTo) : null;\n            var fld = this._dateField;\n            this.filteredData = this.filteredData.filter(function(row){\n                var dv = _parseDate(row[fld]);\n                if (dv == null) return false;\n                if (fromT != null && dv < fromT) return false;\n                if (toT != null && dv > toT) return false;\n                return true;\n            });\n        }\n    };\n})();\n";
  // Central Flow API helpers (used by workflow-actions and bulk-actions styles)
  var flowApiBlock = '';
  var actionStyle = State.selectedStyle || 'simple-status';
  if (actionStyle === 'workflow-actions' || actionStyle === 'bulk-actions') {
    flowApiBlock = "\n// ===== CENTRAL FLOW API (direct workflow transitions) =====\n// Uses the same API as Etrieve Workflow Monitor. Auth via session CSRF token.\n// Reference: Robert Gunning (Softdocs) - 'Approve Packages in Your Inbox' utility.\n\nfunction _getCSRFToken() {\n    var match = document.cookie.split('; ').find(function(row) {\n        return row.indexOf('CSRFToken') === 0;\n    });\n    return match ? match.split('=')[1] : null;\n}\n\nfunction _flowApiRequest(method, url, payload) {\n    var csrfToken = _getCSRFToken();\n    if (!csrfToken) {\n        return Promise.reject(new Error('No CSRF token found. Ensure you are logged into Etrieve Central.'));\n    }\n    var opts = {\n        method: method,\n        headers: {\n            'Content-Type': 'application/json; charset=utf-8',\n            'X-CSRF-Token': csrfToken\n        }\n    };\n    if (payload) { opts.body = JSON.stringify(payload); }\n    return fetch(url, opts).then(function(resp) {\n        var ct = resp.headers.get('content-type');\n        if (ct && ct.indexOf('application/json') !== -1) {\n            return resp.json().then(function(data) {\n                if (!resp.ok) throw new Error(data.message || 'Central API error: HTTP ' + resp.status);\n                return data;\n            });\n        }\n        if (!resp.ok) throw new Error('Central API error: HTTP ' + resp.status);\n        return 'success';\n    });\n}\n\n" + runtimeSource(decisionRuntime);
  }

  return flowApiBlock + "// Runtime HTML escaping to prevent XSS from API data\nfunction _esc(str) {\n    if (str == null) return '';\n    return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/\"/g,'&quot;').replace(/'/g,'&#39;');\n}\n\n// Runtime JS string escaping for onclick attributes (prevents quote breakout)\n// Also HTML-encodes the result for safe use inside HTML attribute values.\nfunction _escJS(str) {\n    if (str == null) return '';\n    var s = String(str).replace(/\\\\/g,'\\\\\\\\').replace(/'/g,\"\\\\'\").replace(/\"/g,'\\\\\"').replace(/\\n/g,'\\\\n').replace(/\\r/g,'');\n    return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');\n}\n\n// URL sanitizer: rejects non-HTTP schemes (defense-in-depth against XSS)\nfunction _safeUrl(url) {\n    if (!url || url === '#') return '#';\n    if (/^https?:\\/\\//i.test(url)) return url;\n    if (url.charAt(0) === '/' && url.charAt(1) !== '/') return url;\n    return '#';\n}\n\n// Toast notification helper\nfunction showToast(msg, type) {\n    var t = document.createElement('div');\n    t.className = 'toast-notification' + (type === 'error' ? ' toast-error' : type === 'success' ? ' toast-success' : '');\n    t.textContent = msg;\n    document.body.appendChild(t);\n    setTimeout(function() { t.classList.add('show'); }, 10);\n    setTimeout(function() { t.remove(); }, 3000);\n}\n\n// Refresh helper (replaces jQuery dependency)\nfunction _refreshDashboard(delayMs) {\n    setTimeout(function() { var rb = document.getElementById('refreshBtn'); if (rb) rb.click(); }, delayMs || 1500);\n}\n\n// Sortable column header helper\nfunction _sortHeader(field, label) {\n    var sf = (typeof dashboard !== 'undefined' && dashboard.sortField === field);\n    var dir = sf ? dashboard.sortDirection : '';\n    var icon = dir === 'asc' ? 'bi-sort-up' : dir === 'desc' ? 'bi-sort-down' : 'bi-arrow-down-up';\n    return '<th onclick=\"dashboard.sortBy(\\'' + _escJS(field) + '\\')\">' + _esc(label) + ' <i class=\"bi ' + icon + ' sort-icon' + (sf ? ' active' : '') + '\"></i></th>';\n}\n\n\n// ===== DIAGNOSTICS (readable without the browser console) =====\n// Failures used to go only to console.error. The person who owns a dashboard does not\n// open developer tools, so a broken source or a View link that cannot resolve reached\n// us as \"it just spins\" and nothing else. _dashLog keeps the last 50 problems in the\n// page and draws a Diagnostics strip with a Copy button, so the owner can paste facts\n// into a ticket instead of describing symptoms.\nvar _dashIssues = [];\nfunction _dashLog(kind, message, detail) {\n    var d = new Date();\n    var det = '';\n    if (detail != null) { det = (typeof detail === 'string') ? detail : (detail.message || String(detail)); }\n    _dashIssues.push({\n        when: d.toLocaleDateString() + ' ' + d.toLocaleTimeString(),\n        kind: kind || 'Issue',\n        message: (message == null) ? '' : String(message),\n        detail: det\n    });\n    while (_dashIssues.length > 50) { _dashIssues.shift(); }\n    try { console.error('[Dashboard][' + (kind || 'Issue') + '] ' + message, detail || ''); } catch (e) {}\n    try { _renderDiagnostics(); } catch (e) {}\n}\nfunction _diagText() {\n    var title = '';\n    try { title = (typeof DashboardConfig !== 'undefined' && DashboardConfig.title) || document.title || 'Dashboard'; } catch (e) { title = 'Dashboard'; }\n    var lines = ['Dashboard: ' + title,\n                 'Page: ' + window.location.href,\n                 'Signed in as: ' + (_viewerName || _viewerLogin || 'not detected'),\n                 'Built by Dashboard Builder v" + ver + "',\n                 'Issues: ' + _dashIssues.length,\n                 ''];\n    _dashIssues.forEach(function(it) {\n        lines.push(it.when + '  [' + it.kind + '] ' + it.message + (it.detail ? ('  |  ' + it.detail) : ''));\n    });\n    return lines.join('\\n');\n}\nfunction _renderDiagnostics() {\n    var host = document.getElementById('dashboardDiagnostics');\n    if (!host) {\n        var anchor = document.querySelector('.dashboard-container') || document.querySelector('.container') || document.body;\n        if (!anchor) return;\n        host = document.createElement('div');\n        host.id = 'dashboardDiagnostics';\n        host.className = 'diag-panel collapsed';\n        anchor.appendChild(host);\n    }\n    if (_dashIssues.length === 0) { host.style.display = 'none'; return; }\n    var n = _dashIssues.length;\n    var rows = _dashIssues.slice().reverse().map(function(it) {\n        return '<div class=\"diag-row\"><span class=\"diag-when\">' + _esc(it.when) + '</span>' +\n            '<span class=\"diag-kind\">' + _esc(it.kind) + '</span>' +\n            '<span class=\"diag-msg\">' + _esc(it.message) +\n            (it.detail ? ('<br><small>' + _esc(it.detail) + '</small>') : '') + '</span></div>';\n    }).join('');\n    host.innerHTML = '<h3 onclick=\"toggleDiagnostics(this)\"><i class=\"bi bi-exclamation-triangle-fill\"></i>' +\n        '<span>Diagnostics: ' + n + ' issue' + (n === 1 ? '' : 's') + ' on this page</span>' +\n        '<i class=\"bi bi-chevron-down diag-caret\"></i></h3>' +\n        '<div class=\"diag-body\"><p class=\"diag-help\">These are the problems this dashboard ran into while you were on it. ' +\n        'Use Copy for support and paste the result into your ticket.</p>' + rows +\n        '<div class=\"diag-actions\">' +\n        '<button type=\"button\" class=\"diag-btn\" onclick=\"copyDiagnostics(this)\">Copy for support</button>' +\n        '<button type=\"button\" class=\"diag-btn diag-btn-quiet\" onclick=\"clearDiagnostics()\">Clear</button>' +\n        '</div></div>';\n    host.style.display = 'block';\n}\nfunction toggleDiagnostics(h) { var p = h.parentNode; if (p) { p.classList.toggle('collapsed'); } }\nfunction clearDiagnostics() { _dashIssues = []; _renderDiagnostics(); }\nfunction copyDiagnostics(btn) {\n    var txt = _diagText();\n    function done() {\n        if (!btn) return;\n        var o = btn.textContent;\n        btn.textContent = 'Copied';\n        setTimeout(function() { btn.textContent = o; }, 1600);\n    }\n    if (navigator.clipboard && navigator.clipboard.writeText) {\n        navigator.clipboard.writeText(txt).then(done, function() { _copyFallback(txt); done(); });\n    } else { _copyFallback(txt); done(); }\n}\nfunction _copyFallback(txt) {\n    var ta = document.createElement('textarea');\n    ta.value = txt;\n    ta.setAttribute('readonly', 'readonly');\n    ta.style.position = 'fixed';\n    ta.style.left = '-9999px';\n    document.body.appendChild(ta);\n    ta.select();\n    try { document.execCommand('copy'); } catch (e) {}\n    document.body.removeChild(ta);\n}\n\n// ===== VIEW LINK GATE (Central scopes an in-flight item to its assignee) =====\n// Central resolves /central/submissions?taskId=... through\n// GET /flow/api/user-dashboard/packages?taskId=, and that endpoint is scoped to the\n// SIGNED-IN user: it returns the package when the task is the caller's, and null for\n// everybody else. Null leaves the tab on a blank page with a spinner and no error\n// text, so on a departmental dashboard a row sitting in another person's queue looks\n// broken to every viewer except the assignee. Verified in a live tenant 2026-08-18.\n// Two defenses, because neither is complete alone:\n//   1. up front, compare the row's assignee against the signed-in user and render\n//      View disabled with the reason, so nobody clicks a link that cannot work;\n//   2. on click, ask that same endpoint and close the blank tab with a message when\n//      it answers null, which covers the rows step 1 cannot judge: a group queue, or\n//      a dashboard generated without the Assignee column.\n// The gate never HIDES View, and every uncertain case falls back to the old behavior.\nvar _viewerName = null;    // stays null until looked up, then '' when unknown\nvar _viewerLogin = null;\n\nfunction _viewerIdentity() {\n    if (_viewerName !== null) return;\n    _viewerName = ''; _viewerLogin = '';\n    try {\n        if (typeof user !== 'undefined' && user) {\n            _viewerName = ((user.FirstName || '') + ' ' + (user.LastName || '')).trim();\n            _viewerLogin = user.UserName || '';\n        }\n    } catch (e) {}\n    if (_viewerName || _viewerLogin) return;\n    // No RequireJS user module: older host, or the page opened outside Central.\n    try {\n        fetch('/flow/api/user', { credentials: 'same-origin', headers: { 'Accept': 'application/json' } })\n            .then(function(r) { return r.ok ? r.json() : null; })\n            .then(function(u) {\n                if (!u) return;\n                _viewerName = u.displayName || u.DisplayName || u.name || u.Name || '';\n                _viewerLogin = u.userName || u.UserName || u.loginId || u.LoginID || '';\n                if (typeof dashboard !== 'undefined' && dashboard && typeof dashboard.render === 'function') { dashboard.render(); }\n            })\n            .catch(function() {});\n    } catch (e) {}\n}\n\n// \"Doe, Jane\" and \"Jane A. Doe\" both reduce to \"doe jane\", so the Actor name and the\n// signed-in name compare without caring about order, punctuation or a middle initial.\nfunction _normName(s) {\n    if (!s) return '';\n    return String(s).toLowerCase().replace(/[^a-z0-9\\s]/g, ' ').split(/\\s+/)\n        .filter(function(w) { return w.length > 1; }).sort().join(' ');\n}\n\n// \"Larry Williams\" -> \"Larry Williams's\", \"Financial Aid Approvers\" -> \"Financial Aid Approvers'\"\nfunction _poss(name) {\n    var s = String(name || '');\n    return s + (/s$/i.test(s) ? '\\u2019' : '\\u2019s');\n}\n\n// Biased toward \"group\" ON PURPOSE. Mistaking a person for a group only costs the\n// up-front disable, and the click probe still catches it. Mistaking a group for a\n// person would disable View on a queue the viewer really is a member of, which is\n// the worse failure, so anything not clearly one human's name counts as a group.\nvar _groupWords = /(group|team|staff|dept|department|office|committee|queue|approver|reviewer|admin|manager|supervisor|coordinator|assistant|specialist|clerk|users|roles|everyone|service|division|board|council|center|centre|registrar|finance|payroll|purchasing|accounting|security|helpdesk|support|records|bursar|advising|faculty|hr)/;\nfunction _looksLikeGroup(name) {\n    if (!name) return true;\n    var s = String(name).trim();\n    if (_groupWords.test(s.toLowerCase())) return true;\n    if (s.indexOf('&') !== -1 || s.indexOf('/') !== -1) return true;\n    var words = s.replace(/[.,]/g, ' ').split(/\\s+/).filter(function(w) { return w.length > 0; });\n    return (words.length > 3 || words.length < 2);\n}\n\nfunction _rowAssignee(row) {\n    if (!row) return '';\n    var keys = ['AssignedTo', 'Assignee', 'AssignedToName', 'CurrentAssignee', 'ActorName', 'Actor'];\n    for (var i = 0; i < keys.length; i++) {\n        var v = row[keys[i]];\n        if (v != null && String(v).trim() !== '') return String(v).trim();\n    }\n    return '';\n}\n\n// An in-flight row is exactly the one carrying the taskId route. The generated SQL\n// emits taskId only for an OPEN task (Status 3); everything else gets the archive\n// route, which resolves for any viewer.\nfunction _isTaskRoute(url) { return /[?&]taskId=/i.test(url || ''); }\n\nfunction _viewGate(row) {\n    var url = (row && row.url) || '';\n    if (!url || url === '#') return { ok: false, reason: 'No link available for this item' };\n    if (!_isTaskRoute(url)) return { ok: true };\n    var who = _rowAssignee(row);\n    if (!who) return { ok: true };                       // no Assignee column: unchanged\n    _viewerIdentity();\n    if (!_viewerName && !_viewerLogin) return { ok: true };\n    var n = _normName(who);\n    if (n && (n === _normName(_viewerName) || n === _normName(_viewerLogin))) return { ok: true };\n    if (_looksLikeGroup(who)) return { ok: true, assignee: who };\n    return { ok: false, reason: 'In ' + _poss(who) + ' queue', assignee: who };\n}\n\n// The single place a View control is built, for every dashboard style.\n// opts: cls, style, label ('' for icon only), icon ('' for none)\nfunction _viewLink(row, opts) {\n    opts = opts || {};\n    var cls = (opts.cls === undefined) ? 'view-btn' : opts.cls;\n    var styleAttr = opts.style ? (' style=\"' + opts.style + '\"') : '';\n    var icon = (opts.icon === undefined) ? 'bi-eye' : opts.icon;\n    var label = (opts.label === undefined) ? 'View' : opts.label;\n    var iconHtml = icon ? ('<i class=\"bi ' + icon + '\"></i>') : '';\n    var inner = iconHtml + (label ? ((iconHtml ? ' ' : '') + _esc(label)) : '');\n    var gate = _viewGate(row);\n    if (!gate.ok) {\n        // There is no View to offer, so show the reason rather than a dead button\n        // still labelled View, which reads as one run-on sentence.\n        var tip = gate.reason + '. Central only opens an in-flight item for the person it is assigned to.';\n        var blockedInner = '<i class=\"bi bi-eye-slash\"></i>' +\n            (label ? (' <span class=\"view-why\">' + _esc(gate.reason) + '</span>') : '');\n        return '<span class=\"' + (cls ? (_esc(cls) + ' ') : '') + 'view-btn-blocked\"' +\n            ' role=\"button\" aria-disabled=\"true\" title=\"' + _esc(tip) + '\"' + styleAttr + '>' + blockedInner + '</span>';\n    }\n    return '<a href=\"' + encodeURI(_safeUrl(row.url || '#')) + '\" target=\"_blank\" rel=\"noopener\"' +\n        (cls ? (' class=\"' + _esc(cls) + '\"') : '') + styleAttr +\n        ' data-assignee=\"' + _esc(gate.assignee || '') + '\" onclick=\"return _openView(event, this)\">' +\n        inner + '</a>';\n}\n\n// Belt and braces. The tab is opened during the click itself so no popup blocker\n// fires, then the same endpoint Central would call is asked directly. A null answer\n// means the item is not resolvable for this account, so the blank tab is closed and\n// the reason is shown rather than leaving a spinner running.\nfunction _openView(ev, el) {\n    if (ev && ev.preventDefault) { ev.preventDefault(); }\n    var url = el ? el.getAttribute('href') : '';\n    if (!url || url === '#') return false;\n    var win = null;\n    try { win = window.open(url, '_blank'); } catch (e) {}\n    if (!win) {\n        _dashLog('View blocked', 'The browser blocked the new tab for this item. Allow pop-ups for this site and try again.', url);\n        showToast('Your browser blocked the new tab. Allow pop-ups for this site.', 'error');\n        return false;\n    }\n    _probeViewTask(url).then(function(state) {\n        if (state === 'unknown' && !_probeWarned) {\n            _probeWarned = true;\n            _dashLog('View check', 'Could not confirm with Central whether this item will open, so it was opened anyway. If the tab spins, the item is in another queue.', url);\n            return;\n        }\n        if (state !== 'unavailable') return;\n        try { if (win && !win.closed) { win.close(); } } catch (e) {}\n        var who = (el.getAttribute('data-assignee') || '').trim();\n        var msg = who\n            ? ('Central will not open that item for you: it is in ' + _poss(who) + ' queue.')\n            : 'Central will not open that item for this account, which almost always means it is in another person\\u2019s queue.';\n        showToast(msg, 'error');\n        _dashLog('View blocked', msg, url);\n    });\n    return false;\n}\n\n// The endpoint REQUIRES X-CSRF-Token off the CSRFToken cookie; without it the answer\n// is \"Missing or invalid CSRF token\", not a package. Reuse the Flow API helper when\n// the style generated one, otherwise read the cookie here, so the gate works in every\n// style and not only the two with workflow actions.\nfunction _viewCsrf() {\n    try {\n        if (typeof _getCSRFToken === 'function') { return _getCSRFToken(); }\n        var hit = document.cookie.split('; ').filter(function(r) { return r.indexOf('CSRFToken=') === 0; })[0];\n        return hit ? hit.split('=')[1] : null;\n    } catch (e) { return null; }\n}\n\nvar _probeWarned = false;\n\n// Returns 'ok' (the viewer can open it), 'unavailable' (Central answered with no\n// package, so the tab would spin) or 'unknown' (the probe could not run). Only\n// 'unavailable' closes the tab: an inconclusive probe must never block a real open.\nfunction _probeViewTask(url) {\n    var m = /[?&]taskId=([^&#]+)/i.exec(url || '');\n    if (!m) return Promise.resolve('ok');\n    var origin;\n    try { origin = new URL(url, window.location.href).origin; } catch (e) { origin = window.location.origin; }\n    var taskId = m[1];\n    try { taskId = decodeURIComponent(taskId); } catch (e) {}\n    var headers = { 'Accept': 'application/json' };\n    var tok = _viewCsrf();\n    if (tok) { headers['X-CSRF-Token'] = tok; }\n    return fetch(origin + '/flow/api/user-dashboard/packages?taskId=' + encodeURIComponent(taskId),\n                 { credentials: 'same-origin', headers: headers })\n        .then(function(r) { return r.ok ? r.text() : null; })\n        .then(function(t) {\n            if (t == null) return 'unknown';\n            var body = String(t).trim();\n            if (body === '' || body === 'null') return 'unavailable';\n            var d = null;\n            try { d = JSON.parse(body); } catch (e) { return 'unknown'; }\n            if (d == null) return 'unavailable';\n            // A success answer is {Item1, Item2} and Item2 carries the rows.\n            var rows = d;\n            if (typeof d === 'object' && !_isArr(d)) {\n                if ('Item2' in d) { rows = d.Item2; }\n                else if ('item2' in d) { rows = d.item2; }\n            }\n            if (rows == null) return 'unavailable';\n            if (_isArr(rows) && rows.length === 0) return 'unavailable';\n            return 'ok';\n        })\n        .catch(function() { return 'unknown'; });\n}\n\nfunction _isArr(v) { return Object.prototype.toString.call(v) === '[object Array]'; }\n\nclass DashboardViewModel {\n    constructor(config) {\n        this.config = config;\n        this.selectedItems = [];\n        this.data = [];\n        this.filteredData = [];\n        this.searchTerm = '';\n        this.activeFilters = {};\n        this._dateField = (config.ui && config.ui.dateField) || '';\n        this._dateFrom = '';\n        this._dateTo = '';\n        this.sortField = (config.ui && config.ui.defaultSort) ? config.ui.defaultSort.field : '';\n        this.sortDirection = (config.ui && config.ui.defaultSort) ? config.ui.defaultSort.direction : 'asc';\n    }\n\n    applyFilters() {\n        this.filteredData = this.data.filter(row => {\n            if (this.matchesChip && !this.matchesChip(row)) return false;\n            if (this.searchTerm) {\n                const searchLower = this.searchTerm.trim().toLowerCase();\n                const matches = Object.values(row).some(val => String(val).toLowerCase().includes(searchLower));\n                if (!matches) return false;\n            }\n            for (const [field, value] of Object.entries(this.activeFilters)) {\n                if (value != null && value !== '' && (row[field] == null || String(row[field]) !== String(value))) return false;\n            }\n            return true;\n        });\n        this.applySorting();\n    }\n\n    sortBy(field) {\n        if (this.sortField === field) {\n            this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';\n        } else {\n            this.sortField = field;\n            this.sortDirection = 'asc';\n        }\n        this.applySorting();\n        this.render();\n    }\n\n    applySorting() {\n        if (!this.sortField) return;\n        var field = this.sortField;\n        var dateColumn = field === this._dateField;\n        var dir = this.sortDirection === 'desc' ? -1 : 1;\n        var dateRe = /^(\\d{1,2})\\/(\\d{1,2})\\/(\\d{4})$/;\n        this.filteredData.sort(function(a, b) {\n            var va = a[field], vb = b[field];\n            if (dateColumn) {\n                var left = _parseDate(va), right = _parseDate(vb);\n                if (left == null || right == null) return (left == null) - (right == null);\n                return (left - right) * dir;\n            }\n            if (va == null) va = '';\n            if (vb == null) vb = '';\n            // Try date comparison (MM/DD/YYYY)\n            var da = String(va).match(dateRe), db = String(vb).match(dateRe);\n            if (da && db) {\n                var ta = new Date(da[3], da[1]-1, da[2]).getTime();\n                var tb = new Date(db[3], db[1]-1, db[2]).getTime();\n                return (ta - tb) * dir;\n            }\n            // Try numeric comparison\n            var na = Number(va), nb = Number(vb);\n            if (!isNaN(na) && !isNaN(nb) && va !== '' && vb !== '') return (na - nb) * dir;\n            return String(va).localeCompare(String(vb)) * dir;\n        });\n    }\n\n    getRowsForSwimlane(swimlane) {\n        return this.filteredData.filter(function(row){return matchesLane(row,swimlane);});\n    }\n\n    showError(message) {\n        const container = document.getElementById('dashboardContent');\n        if (container) {\n            container.innerHTML = '<div class=\"error-message\"><i class=\"bi bi-exclamation-triangle\"></i> ' + _esc(message) + '</div>';\n        }\n    }\n}\n" + runtimeSource(dashboardDataRuntime) + cellBlock + notesBlock + dateBlock;
}
function vmInit() {
  return "\n// ===== SUMMARY CHART (counts per swimlane) =====\n(function(){\n    if (typeof DashboardViewModel === 'undefined') return;\n    var _origR = DashboardViewModel.prototype.render;\n    DashboardViewModel.prototype.render = function(){\n        if (_origR) _origR.call(this);\n        try { _renderSummaryChart(this); } catch(e) {}\n    };\n})();\nfunction _renderSummaryChart(vm){\n    var el = document.getElementById('dashboardChart');\n    if (!el || !vm || !vm.config || !vm.config.swimlanes) return;\n    var lanes = vm.config.swimlanes;\n    var union = new Set();\n    var counts = lanes.map(function(sl) {\n        var rows = vm.getRowsForSwimlane(sl);\n        rows.forEach(function(row){ union.add(row); });\n        return { name: sl.name, n: rows.length };\n    });\n    var total = union.size;\n    if (lanes.length < 2 || total === 0) { el.style.display = 'none'; return; }\n    var max = counts.reduce(function(a,c){ return Math.max(a, c.n); }, 0) || 1;\n    var rowsHtml = counts.map(function(c){\n        var pct = Math.round((c.n / max) * 100);\n        return '<div class=\\\"chart-row\\\"><span class=\\\"chart-label\\\" title=\\\"' + _esc(c.name) + '\\\">' + _esc(c.name) + '</span><span class=\\\"chart-bar-wrap\\\"><span class=\\\"chart-bar\\\" style=\\\"width:' + pct + '%;\\\"></span></span><span class=\\\"chart-val\\\">' + c.n + '</span></div>';\n    }).join('');\n    el.innerHTML = '<h3 onclick=\\\"toggleChart(this)\\\"><i class=\\\"bi bi-bar-chart-fill\\\"></i> Overview: ' + total + ' item' + (total === 1 ? '' : 's') + '<i class=\\\"bi bi-chevron-down\\\" style=\\\"margin-left:auto;font-size:0.8rem;\\\"></i></h3><div class=\\\"chart-body\\\">' + rowsHtml + '</div>';\n    el.style.display = 'block';\n}\nfunction toggleChart(h){ var c = h.closest('.summary-chart'); if (c) c.classList.toggle('collapsed'); }\n\nconsole.log('[Dashboard] viewmodel.js loaded');\n\nfunction toggleSwimlane(header) {\n    var content = header.nextElementSibling;\n    var icon = header.querySelector('i');\n    content.classList.toggle('collapsed');\n    icon.classList.toggle('bi-chevron-down');\n    icon.classList.toggle('bi-chevron-right');\n}\n\n// ============================================================\n// Etrieve Viewmodel Registration\n// ============================================================\n// Follows the same pattern as the wizard: unnamed define with\n// vmBase, user, integration, and configuration as dependencies.\n// Etrieve calls vm.onLoad() after the form is ready.\ndefine([\n    'knockout',\n    'vmBase',\n    'user',\n    'integration',\n    'template/configuration'\n], function(ko, vm, user, integration, config) {\n    console.log('[Dashboard] define() callback fired. integration:', typeof integration, ', user:', typeof user, ', config:', typeof config);\n\n    // Make integration available as a global for the DashboardViewModel class\n    window.integration = integration;\n    window.user = user;\n\n    // Use the config module return value, or fall back to global DashboardConfig\n    var cfg = (config && config.integration) ? config : (typeof DashboardConfig !== 'undefined' ? DashboardConfig : null);\n\n    vm.onLoad = function(source, inputValues) {\n        console.log('[Dashboard] onLoad fired');\n        if (!cfg) {\n            console.error('[Dashboard] No DashboardConfig found! Make sure configuration.js is uploaded.');\n            return;\n        }\n        if (typeof DashboardViewModel === 'undefined') {\n            console.error('[Dashboard] DashboardViewModel class not found!');\n            return;\n        }\n\n        cfg.currentUser = '';\n    // Set current user\n        if (user && user.UserName) {\n            cfg.currentUser = user.UserName;\n            console.log('[Dashboard] Current user: ' + user.UserName);\n        }\n\n        function _startDashboard() {\n            try {\n                console.log('[Dashboard] Initializing with source: ' + (cfg.integration.source || cfg.integration.contentSource || cfg.sourceName));\n                window.dashboard = new DashboardViewModel(cfg);\n                window.dashboard.loadData();\n                if (window._dashboardRefreshTimer) { clearTimeout(window._dashboardRefreshTimer); }\n                var refreshMs = (cfg.integration.refreshInterval == null) ? 300000 : (cfg.integration.refreshInterval === 0 ? 0 : Math.max(cfg.integration.refreshInterval, 30000));\n                if (refreshMs > 0) {\n                    (function scheduleRefresh() {\n                        window._dashboardRefreshTimer = setTimeout(function() {\n                            if (window.dashboard) { window.dashboard.loadData(); }\n                            scheduleRefresh();\n                        }, refreshMs);\n                    })();\n                }\n                console.log('[Dashboard] Initialization complete, loadData() called.');\n            } catch(e) {\n                console.error('[Dashboard] Error during initialization:', e);\n            }\n        }\n\n        _startDashboard();\n    };\n\n    vm.setDefaults = function(source, inputValues) {};\n    vm.afterLoad = function() {};\n\n    return vm;\n});\n";
}
function vmExportFn() { return runtimeSource(exportRuntime); }
function generateVM_simple() {
  return vmPreamble() + vmBaseClass() + "\nDashboardViewModel.prototype.render = function() {\n    var container = document.getElementById('dashboardContent');\n    if (!container) return;\n    var self = this;\n    container.innerHTML = this.config.swimlanes.map(function(sl) {\n        var rows = self.getRowsForSwimlane(sl);\n        return self.renderSwimlane(sl, rows);\n    }).join('');\n};\n\nDashboardViewModel.prototype.renderSwimlane = function(swimlane, rows) {\n    var self = this;\n    // Combined mode: render separate tables for Documents vs Forms\n    if (this.config.contentColumns && this.config.formsColumns) {\n        var docRows = rows.filter(function(r) { return r.RecordType === 'Document'; });\n        var formRows = rows.filter(function(r) { return r.RecordType === 'Form'; });\n        var html = '<div class=\"swimlane\">' +\n            '<div class=\"swimlane-header\" onclick=\"toggleSwimlane(this)\">' +\n                '<i class=\"bi bi-chevron-down\"></i>' +\n                '<span>' + _esc(swimlane.name) + '</span>' +\n                '<span class=\"count\">' + rows.length + '</span>' +\n                '<button class=\"export-btn\" onclick=\"event.stopPropagation(); exportSwimlane(this)\">Export</button>' +\n            '</div>' +\n            '<div class=\"swimlane-content\">';\n        if (docRows.length > 0) {\n            var dh = this.config.contentColumns.map(function(col) { return _sortHeader(col.field, col.label); }).join('');\n            var dr = docRows.map(function(row) { return self.renderRowWithCols(row, self.config.contentColumns); }).join('');\n            html += '<h6 style=\"margin:10px 0 5px;color:#666;font-size:0.85rem;\"><i class=\"bi bi-file-earmark-text\"></i> Documents (' + docRows.length + ')</h6>' +\n                '<table class=\"data-table\"><thead><tr>' + dh + '<th>Actions</th></tr></thead><tbody>' + dr + '</tbody></table>';\n        }\n        if (formRows.length > 0) {\n            var fh = this.config.formsColumns.map(function(col) { return _sortHeader(col.field, col.label); }).join('');\n            var fr = formRows.map(function(row) { return self.renderRowWithCols(row, self.config.formsColumns); }).join('');\n            html += '<h6 style=\"margin:15px 0 5px;color:#666;font-size:0.85rem;\"><i class=\"bi bi-ui-checks\"></i> Forms (' + formRows.length + ')</h6>' +\n                '<table class=\"data-table\"><thead><tr>' + fh + '<th>Actions</th></tr></thead><tbody>' + fr + '</tbody></table>';\n        }\n        if (docRows.length === 0 && formRows.length === 0) {\n            html += '<p style=\"text-align:center;color:#999;padding:20px;\">No items</p>';\n        }\n        html += '</div></div>';\n        return html;\n    }\n    // Standard single-source render\n    var colHeaders = this.config.columns.map(function(col) { return _sortHeader(col.field, col.label); }).join('');\n    var rowsHtml = rows.map(function(row) { return self.renderRow(row); }).join('');\n    return '<div class=\"swimlane\">' +\n        '<div class=\"swimlane-header\" onclick=\"toggleSwimlane(this)\">' +\n            '<i class=\"bi bi-chevron-down\"></i>' +\n            '<span>' + _esc(swimlane.name) + '</span>' +\n            '<span class=\"count\">' + rows.length + '</span>' +\n            '<button class=\"export-btn\" onclick=\"event.stopPropagation(); exportSwimlane(this)\">Export</button>' +\n        '</div>' +\n        '<div class=\"swimlane-content\">' +\n            '<table class=\"data-table\"><thead><tr>' + colHeaders + '<th>Actions</th></tr></thead>' +\n            '<tbody>' + rowsHtml + '</tbody></table>' +\n        '</div></div>';\n};\n\nDashboardViewModel.prototype.renderRowWithCols = function(row, cols) {\n    var cells = cols.map(function(col) { return _cell(row, col); }).join('');\n    return '<tr>' + cells + '<td>' + _viewLink(row) + '</td></tr>';\n};\n\nDashboardViewModel.prototype.renderRow = function(row) {\n    var cells = this.config.columns.map(function(col) { return _cell(row, col); }).join('');\n    return '<tr>' + cells + '<td>' + _viewLink(row) + '</td></tr>';\n};\n" + vmExportFn() + vmInit();
}
function generateVM_expandable() {
  var detailFields = State.styleConfig.detailFields || [];
  var allFields = getAllFields();
  var detailFieldDefs = detailFields.map(function (id) {
    var f = allFields.find(function (x) {
      return String(x.id) === String(id);
    });
    return f ? {
      field: f.alias || f.id,
      label: f.name
    } : {
      field: id,
      label: String(id)
    };
  });
  var isPdf = State.selectedStyle === 'pdf-signatures';
  return vmPreamble() + vmBaseClass() + "\nDashboardViewModel.prototype.detailFields = ".concat(JSON.stringify(detailFieldDefs), ";\n\nDashboardViewModel.prototype.render = function() {\n    var container = document.getElementById('dashboardContent');\n    if (!container) return;\n    var self = this;\n    container.innerHTML = this.config.swimlanes.map(function(sl) {\n        var rows = self.getRowsForSwimlane(sl);\n        return self.renderSwimlane(sl, rows);\n    }).join('');\n};\n\nDashboardViewModel.prototype.renderSwimlane = function(swimlane, rows) {\n    var self = this;\n    var colHeaders = this.config.columns.map(function(col) { return _sortHeader(col.field, col.label); }).join('');\n    var rowsHtml = rows.map(function(row) { return self.renderExpandableRow(row); }).join('');\n    return '<div class=\"swimlane\">' +\n        '<div class=\"swimlane-header\" onclick=\"toggleSwimlane(this)\">' +\n            '<i class=\"bi bi-chevron-down\"></i><span>' + _esc(swimlane.name) + '</span><span class=\"count\">' + rows.length + '</span>' +\n            '<button class=\"export-btn\" onclick=\"event.stopPropagation(); exportSwimlane(this)\">Export</button>' +\n        '</div>' +\n        '<div class=\"swimlane-content\"><table class=\"data-table\"><thead><tr><th style=\"width:40px;\"></th>' + colHeaders + '<th>Actions</th></tr></thead>' +\n        '<tbody>' + rowsHtml + '</tbody></table></div></div>';\n};\n\nDashboardViewModel.prototype.renderExpandableRow = function(row) {\n    var cells = this.config.columns.map(function(col) { return _cell(row, col); }).join('');\n    var detailHtml = this.detailFields.map(function(df) {\n        return '<div class=\"detail-item\"><label>' + _esc(df.label) + '</label><span>' + _esc(row[df.field] == null ? '-' : row[df.field]) + '</span></div>';\n    }).join('');\n    ").concat(isPdf ? "detailHtml += '<div class=\"detail-item\"><label>Signature</label><div class=\"signature-display\">' + _esc(row.Signature || 'Unavailable') + '</div></div>';" : '', "\n    var printBtn = this.config.style === 'pdf-signatures' ? '<button type=\"button\" onclick=\"printSummary(' + this.filteredData.indexOf(row) + ')\">Print / Save PDF</button>' : '';\n    var colSpan = this.config.columns.length + 1;\n    return '<tr class=\"data-row\"><td><button class=\"toggle-btn\" onclick=\"toggleExpandableRow(this)\">+</button></td>' + cells +\n        '<td>' + _viewLink(row) + printBtn + '</td></tr>' +\n        '<tr class=\"child-row\" style=\"display:none;\"><td></td><td colspan=\"' + colSpan + '\"><div class=\"detail-grid\">' + detailHtml + '</div></td></tr>' +\n        '<tr class=\"separator-bar\" style=\"display:none;\"><td colspan=\"' + (colSpan + 1) + '\"></td></tr>';\n};\n\nfunction toggleExpandableRow(btn) {\n    var row = btn.closest('tr');\n    var child = row.nextElementSibling;\n    var sep = child.nextElementSibling;\n    var showing = child.style.display === 'none';\n    child.style.display = showing ? '' : 'none';\n    if (sep && sep.classList.contains('separator-bar')) sep.style.display = showing ? '' : 'none';\n    btn.textContent = showing ? '-' : '+';\n}\n") + vmExportFn() + (isPdf ? runtimeSource(printRuntime) : "") + vmInit();
}
function generateVM_alphaSplit() {
  var fieldAlias = resolveFieldAlias(State.styleConfig.nameField) || 'LastName';
  var ranges = State.styleConfig.alphaRanges || [['A', 'H'], ['I', 'P'], ['Q', 'Z']];
  return vmPreamble() + vmBaseClass() + "\nDashboardViewModel.prototype.alphaField = '".concat(escapeJS(String(fieldAlias)), "';\nDashboardViewModel.prototype.alphaRanges = ").concat(JSON.stringify(ranges), ";\n\nDashboardViewModel.prototype.render = function() {\n    var container = document.getElementById('dashboardContent');\n    if (!container) return;\n    var self = this;\n    var buckets = this.alphaRanges.map(function(range) {\n        return { start: String(range[0]).toUpperCase(), end: String(range[1]).toUpperCase(), rows: [] };\n    });\n    var other = [];\n    this.filteredData.forEach(function(row) {\n        var raw = row[self.alphaField];\n        var c = String(raw == null ? '' : raw).trim().normalize('NFD').replace(/[\\u0300-\\u036f]/g,'').charAt(0).toUpperCase();\n        var match = buckets.find(function(group){ return c && c >= group.start && c <= group.end; });\n        (match ? match.rows : other).push(row);\n    });\n    container.innerHTML = buckets.map(function(group) {\n        return self.renderSwimlane({ name: group.start + ' - ' + group.end }, group.rows);\n    }).join('') + (other.length ? self.renderSwimlane({name:'Other / missing'}, other) : '');\n};\n\nDashboardViewModel.prototype.renderSwimlane = function(swimlane, rows) {\n    var self = this;\n    var colHeaders = this.config.columns.map(function(col) { return _sortHeader(col.field, col.label); }).join('');\n    var rowsHtml = rows.map(function(row) {\n        var cells = self.config.columns.map(function(col) { return _cell(row, col); }).join('');\n        return '<tr>' + cells + '<td>' + _viewLink(row) + '</td></tr>';\n    }).join('');\n    return '<div class=\"swimlane\"><div class=\"swimlane-header\" onclick=\"toggleSwimlane(this)\">' +\n        '<i class=\"bi bi-chevron-down\"></i><span>' + _esc(swimlane.name) + '</span><span class=\"count\">' + rows.length + '</span></div>' +\n        '<div class=\"swimlane-content\"><table class=\"data-table\"><thead><tr>' + colHeaders + '<th>Actions</th></tr></thead>' +\n        '<tbody>' + rowsHtml + '</tbody></table></div></div>';\n};\n") + vmInit();
}
function claimsRuntime() {
  DashboardViewModel.prototype.readClaims = function (rows) {
    return sourceRows(claimsStatusIntegration).then(function (claims) {
      var map = new Map(
        claims.map(function (c) {
          return [String(c.FormID), c];
        })
      );
      var now = new Date();
      function day(d) {
        return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
      }
      rows.forEach(function (row) {
        var claim = map.get(recordKey(row));
        row.ClaimedBy = claim ? claim.ClaimedBy : null;
        row._mine = !!claim && Number(claim.IsMine) === 1;
        var docDate = (DashboardConfig.contentColumns || DashboardConfig.columns).find(function (c) {
          return c.type === 'date';
        });
        var t = _parseDate(
          row.RecordType === 'Document'
            ? (docDate && row[docDate.field]) || row.DocumentDate || row.Created
            : row.SubmittedDate
        );
        if (row.AgeDays == null)
          row.AgeDays = t == null ? null : Math.max(0, (day(now) - day(new Date(t))) / 86400000);
      });
    });
  };
  DashboardViewModel.prototype.matchesChip = function (row) {
    var chip = String(this.activeChip || 'All').toLowerCase();
    if (chip === 'all') return true;
    var age = chip.match(/^(\d+)\+?\s*days?$/);
    if (age) return row.AgeDays != null && row.AgeDays >= Number(age[1]);
    if (chip === 'my claims') return row._mine;
    if (chip === 'unclaimed') return !row.ClaimedBy;
    if (chip === 'claimed') return !!row.ClaimedBy;
    return Object.values(row).some(function (v) {
      return String(v).toLowerCase().includes(chip);
    });
  };
  DashboardViewModel.prototype.setChip = function (chip) {
    this.activeChip = chip;
    this.applyFilters();
    this.render();
  };
  DashboardViewModel.prototype.toggleAll = function (cb) {
    cb.closest('table')
      .querySelectorAll('.row-checkbox')
      .forEach(function (c) {
        c.checked = cb.checked;
      });
  };
  DashboardViewModel.prototype.claimSelected = function () {
    return this.changeClaims(true);
  };
  DashboardViewModel.prototype.unclaimSelected = function () {
    return this.changeClaims(false);
  };
  DashboardViewModel.prototype.changeClaims = function (claim) {
    if (this.claimBusy) return;
    var ids = new Set(
      Array.from(document.querySelectorAll('.row-checkbox:checked'), function (c) {
        return c.dataset.id;
      }).filter(Boolean)
    );
    if (!ids.size) return showToast('Select items first.', 'warning');
    var self = this;
    this.claimBusy = true;
    return Promise.all(
      Array.from(ids, function (id) {
        return saveRecord(claim ? claimIntegration : unclaimIntegration, { FormID: id }).then(
          function () {
            return null;
          },
          function (e) {
            return id + ' ' + e.message;
          }
        );
      })
    )
      .then(function (out) {
        var failed = out.filter(Boolean);
        showToast(
          (claim ? 'Claimed ' : 'Released ') +
            (out.length - failed.length) +
            ' of ' +
            out.length +
            (failed.length ? '. ' + failed.join(', ') : ''),
          failed.length ? 'error' : 'success'
        );
        return self.loadData();
      })
      .finally(function () {
        self.claimBusy = false;
      });
  };
}

function generateVM_claims() {
  var chips = State.styleConfig.filterChips || ['All'];
  var warn = State.styleConfig.ageBadgeWarning || 30;
  var crit = State.styleConfig.ageBadgeCritical || 60;
  return vmPreamble() + vmBaseClass() + "\nDashboardViewModel.prototype.filterChips = ".concat(JSON.stringify(chips), ";\nDashboardViewModel.prototype.activeChip = 'All';\n\nDashboardViewModel.prototype.render = function() {\n    var container = document.getElementById('dashboardContent');\n    if (!container) return;\n    var self = this;\n    var myItems = this.filteredData.filter(function(r) { return r._mine; });\n\n    var statsHtml = '<div class=\"personal-stats\"><h6><i class=\"bi bi-person-circle\"></i> Your Stats</h6>' +\n        '<div class=\"stat-row\"><div class=\"stat-item\"><div class=\"stat-value\">' + myItems.length + '</div><div class=\"stat-label\">My Claimed</div></div>' +\n        '<div class=\"stat-item\"><div class=\"stat-value\">' + this.filteredData.length + '</div><div class=\"stat-label\">Total</div></div></div></div>';\n\n    var chipsHtml = this.filterChips.map(function(c) {\n        return '<span class=\"filter-chip ' + (self.activeChip === c ? 'active' : '') + '\" onclick=\"dashboard.setChip(\\'' + _escJS(c) + '\\')\">' + _esc(c) + '</span>';\n    }).join('');\n\n    var actionBar = '<div class=\"action-bar\"><div class=\"action-bar-left\">' +\n        '<button class=\"btn-claim\" onclick=\"dashboard.claimSelected()\"><i class=\"bi bi-hand-index\"></i> Claim Selected</button>' +\n        '<button class=\"btn-unclaim\" onclick=\"dashboard.unclaimSelected()\"><i class=\"bi bi-hand-index-thumb\"></i> Unclaim</button></div>' +\n        '<div class=\"action-bar-right\"><div class=\"quick-filters\">' + chipsHtml + '</div></div></div>';\n\n    var swimlanesHtml = this.config.swimlanes.map(function(sl) {\n        var rows = self.getRowsForSwimlane(sl);\n        return self.renderClaimsSwimlane(sl, rows);\n    }).join('');\n\n    container.innerHTML = statsHtml + actionBar + swimlanesHtml;\n};\n\nDashboardViewModel.prototype.renderClaimsSwimlane = function(swimlane, rows) {\n    var self = this;\n    var colHeaders = this.config.columns.map(function(col) { return _sortHeader(col.field, col.label); }).join('');\n    var rowsHtml = rows.map(function(row) { return self.renderClaimsRow(row); }).join('');\n    return '<div class=\"swimlane\"><div class=\"swimlane-header\" onclick=\"toggleSwimlane(this)\">' +\n        '<i class=\"bi bi-chevron-down\"></i><span>' + _esc(swimlane.name) + '</span><span class=\"count\">' + rows.length + '</span></div>' +\n        '<div class=\"swimlane-content\"><table class=\"data-table\" style=\"min-width:1100px;\"><thead><tr>' +\n        '<th style=\"width:40px;\"><input type=\"checkbox\" data-notsaved=\"true\" onchange=\"dashboard.toggleAll(this)\"></th><th>Status</th>' + colHeaders + '<th>Age</th><th>Actions</th></tr></thead>' +\n        '<tbody>' + rowsHtml + '</tbody></table></div></div>';\n};\n\nDashboardViewModel.prototype.renderClaimsRow = function(row) {\n    var age = row.AgeDays;\n    var ageBadge = age != null && age >= ").concat(crit, " ? 'age-badge-critical' : age >= ").concat(warn, " ? 'age-badge-warning' : 'age-badge-normal';\n    var claimed = row.ClaimedBy ? '<span class=\"badge-claimed\">' + _esc(row.ClaimedBy) + '</span>' : '<span class=\"badge-unclaimed\">Unclaimed</span>';\n    var cells = this.config.columns.map(function(col) { return _cell(row, col); }).join('');\n    var id = _esc(recordKey(row));\n    return '<tr><td style=\"width:40px;\"><input type=\"checkbox\" class=\"row-checkbox\" data-notsaved=\"true\" data-id=\"' + id + '\"></td>' +\n        '<td>' + claimed + '</td>' + cells +\n        '<td><span class=\"age-badge ' + ageBadge + '\">' + (age == null ? 'Unknown' : _esc(age) + 'd') + '</span></td>' +\n        '<td>' + _viewLink(row) + '</td></tr>';\n};\n\n") + runtimeSource(claimsRuntime) + vmInit();
}
function supportedActions() {
  var map = Object.create(null);
  State.swimlanes.forEach(function (lane) {
    var actions = (State.styleConfig.workflowActions || {})[lane.name];
    map[lane.name] = Array.isArray(actions)
      ? actions.filter(function (a) {
          return a.label === 'Approve' || a.label === 'Deny';
        })
      : [];
  });
  return map;
}
function generateVM_workflow() {
  var actionsMap = supportedActions();
  return vmPreamble() + vmBaseClass() + "\nDashboardViewModel.prototype.workflowActions = ".concat(JSON.stringify(actionsMap), ";\n\nDashboardViewModel.prototype.render = function() {\n    var container = document.getElementById('dashboardContent');\n    if (!container) return;\n    var self = this;\n    container.innerHTML = this.config.swimlanes.map(function(sl) {\n        var rows = self.getRowsForSwimlane(sl);\n        return self.renderWorkflowSwimlane(sl, rows);\n    }).join('') + '<div id=\"confirmationModal\" class=\"confirmation-modal\"><div class=\"modal-content-custom\">' +\n        '<h5 id=\"modalTitle\"></h5><p id=\"modalMessage\"></p>' +\n        '<div class=\"modal-actions\"><button class=\"btn btn-secondary\" onclick=\"hideConfirmationModal()\">Cancel</button>' +\n        '<button class=\"btn btn-primary\" onclick=\"confirmAction()\">Confirm</button></div></div></div>';\n};\n\nDashboardViewModel.prototype.renderWorkflowSwimlane = function(swimlane, rows) {\n    var self = this;\n    var colors = ['#ffc107', '#17a2b8', '#007bff', '#28a745', '#dc3545', '#6f42c1'];\n    var idx = this.config.swimlanes.indexOf(swimlane);\n    var color = colors[idx % colors.length];\n    var textColor = idx === 0 ? '#000' : '#fff';\n    var colHeaders = this.config.columns.map(function(col) { return _sortHeader(col.field, col.label); }).join('');\n    var rowsHtml = rows.map(function(row) { return self.renderActionRow(row, swimlane.name); }).join('');\n    return '<div class=\"swimlane\"><div class=\"swimlane-header\" onclick=\"toggleSwimlane(this)\" style=\"background:linear-gradient(135deg,' + color + ' 0%,' + color + 'cc 100%);color:' + textColor + ';\">' +\n        '<i class=\"bi bi-chevron-down\"></i><span>' + _esc(swimlane.name) + '</span><span class=\"count\" style=\"background:rgba(0,0,0,0.2);color:#fff;\">' + rows.length + '</span></div>' +\n        '<div class=\"swimlane-content\"><table class=\"data-table\"><thead><tr><th>Actions</th>' + colHeaders + '</tr></thead>' +\n        '<tbody>' + rowsHtml + '</tbody></table></div></div>';\n};\n\nDashboardViewModel.prototype.renderActionRow = function(row, swimlaneName) {\n    var actions = (Array.isArray(this.workflowActions[swimlaneName])?this.workflowActions[swimlaneName]:[]).filter(function(a){return _getDecisionId(a.label);});\n    var id = row.DocumentID || row.FormID || '';\n    var taskId = activeTask(row);\n    var btns = actions.map(function(a) {\n        if (!taskId) return '<button class=\"btn btn-' + _esc(a.btnStyle) + ' action-btn\" disabled title=\"No active workflow task\"><i class=\"bi ' + _esc(a.icon) + '\"></i> ' + _esc(a.label) + '</button>';\n        return '<button class=\"btn btn-' + _esc(a.btnStyle) + ' action-btn\" onclick=\"showConfirmationModal(\\'' + _escJS(a.label) + '\\',\\'' + _escJS(id) + '\\',\\'' + _escJS(taskId) + '\\')\"><i class=\"bi ' + _esc(a.icon) + '\"></i> ' + _esc(a.label) + '</button>';\n    }).join(' ');\n    var viewBtn = _viewLink(row, { cls: 'btn btn-success action-btn', label: '' });\n    var cells = this.config.columns.map(function(col) { return _cell(row, col); }).join('');\n    return '<tr><td style=\"white-space:nowrap;\">' + viewBtn + ' ' + btns + '</td>' + cells + '</tr>';\n};\n\n") + runtimeSource(workflowRuntime) + vmInit();
}
function generateVM_survey() {
  var sc = State.styleConfig;
  // Resolve field id -> SQL column alias (mirrors generateConfigJS). The picker stores
  // the field id; the row data is keyed by the SQL column (content alias / form label),
  // so the raw id would read a nonexistent property and render blank stats + cards.
  var ratingF = escapeJS(resolveFieldAlias(sc.ratingField) || 'Rating');
  var commentF = escapeJS(resolveFieldAlias(sc.commentField) || 'Comments');
  var deptF = escapeJS(resolveFieldAlias(sc.departmentField) || 'Department');
  return vmPreamble() + vmBaseClass() + "\nDashboardViewModel.prototype.currentView = 'table';\n\nDashboardViewModel.prototype.render = function() {\n    var container = document.getElementById('dashboardContent');\n    if (!container) return;\n    var self = this;\n    var total = this.filteredData.length;\n    var deptSet = Object.create(null);\n    var ratingSum = 0; var ratingCount = 0;\n    this.filteredData.forEach(function(r) {\n        var dept = r['".concat(deptF, "'];\n        if (dept != null && String(dept).trim()) deptSet[String(dept).trim()] = true;\n        var rating = r['").concat(ratingF, "'];\n        var v = rating == null || !String(rating).trim() ? NaN : Number(rating);\n        if (Number.isFinite(v) && v >= 0 && v <= 5) { ratingSum += v; ratingCount++; }\n    });\n    var avgRating = ratingCount > 0 ? (ratingSum / ratingCount).toFixed(1) : 'N/A';\n\n    var statsHtml = '<div class=\"survey-stats-row\">' +\n        '<div class=\"survey-stat-card\"><h3>' + total + '</h3><small>Total Responses</small></div>' +\n        '<div class=\"survey-stat-card\"><h3>' + Object.keys(deptSet).length + '</h3><small>Departments</small></div>' +\n        '<div class=\"survey-stat-card\"><h3>' + avgRating + '</h3><small>Avg Rating</small></div></div>';\n\n    var viewToggle = '<div class=\"action-bar\"><div class=\"action-bar-left\"><strong>View Mode:</strong>' +\n        '<button class=\"btn btn-sm ' + (this.currentView==='table'?'btn-primary':'btn-outline-primary') + '\" onclick=\"dashboard.switchView(\\'table\\')\">Table</button>' +\n        '<button class=\"btn btn-sm ' + (this.currentView==='cards'?'btn-primary':'btn-outline-primary') + '\" onclick=\"dashboard.switchView(\\'cards\\')\">Cards</button></div></div>';\n\n    var viewHtml = this.currentView === 'table' ? this.renderTableView() : this.renderCardsView();\n    container.innerHTML = statsHtml + viewToggle + viewHtml;\n};\n\nDashboardViewModel.prototype.renderTableView = function() {\n    var self = this;\n    var colHeaders = this.config.columns.map(function(col) { return _sortHeader(col.field, col.label); }).join('');\n    var rows = this.filteredData.map(function(row) {\n        return '<tr>' + self.config.columns.map(function(col) { return _cell(row, col); }).join('') + '<td>' + _viewLink(row) + '</td></tr>';\n    }).join('');\n    return '<table class=\"data-table\"><thead><tr>' + colHeaders + '<th>Actions</th></tr></thead><tbody>' + rows + '</tbody></table>';\n};\n\nDashboardViewModel.prototype.renderCardsView = function() {\n    return '<div class=\"survey-cards-grid\">' + this.filteredData.map(function(row) {\n        var rating = row['").concat(ratingF, "'];\n        var comment = row['").concat(commentF, "'];\n        comment = comment == null ? '' : String(comment);\n        var dept = row['").concat(deptF, "'];\n        var v = rating == null || !String(rating).trim() ? NaN : Number(rating);\n        var validRating = Number.isFinite(v) && v >= 0 && v <= 5;\n        var color = !validRating ? '#58636f' : v >= 4 ? '#176037' : v >= 3 ? '#805300' : '#a11b2a';\n        return '<div class=\"survey-response-card\" style=\"border-left:4px solid ' + color + ';\">' +\n            '<div style=\"display:flex;justify-content:space-between;margin-bottom:8px;\">' +\n            '<span class=\"badge\" style=\"background:' + color + ';color:#fff;\">' + (validRating ? _esc(v) + '/5' : 'N/A') + '</span>' +\n            '<small style=\"color:var(--muted);\">' + _esc(dept) + '</small></div>' +\n            '<p style=\"font-size:0.9rem;\">' + _esc(comment.substring(0, 200)) + (comment.length > 200 ? '...' : '') + '</p>' + (typeof _noteInput === 'function' ? _noteInput(row) : '') + (row.url ? _viewLink(row, { style: 'font-size:0.85rem;' }) : '') + '</div>';\n    }).join('') + '</div>';\n};\n\nDashboardViewModel.prototype.switchView = function(view) { this.currentView = view; this.render(); };\n") + vmInit();
}
function votingRuntime() {
  function voteSlot(i) {
    return String.fromCharCode(65 + i);
  }
  DashboardViewModel.prototype.readVotes = function (rows, request) {
    var self = this;
    self.memberSlot = null;
    return Promise.all([
      sourceRows(getUserInfoIntegration, { DocumentID: '' }),
      sourceRows(voteStatusIntegration)
    ]).then(function (results) {
      if (self._request !== request) return;
      var userInfo = results[0].length === 1 && results[0][0];
      if (
        userInfo &&
        (userInfo.CanVote === true || Number(userInfo.CanVote) === 1) &&
        self.members.some(function (_, i) {
          return voteSlot(i) === userInfo.MemberSlot;
        })
      )
        self.memberSlot = userInfo.MemberSlot;
      var byId = new Map(
        results[1].map(function (v) {
          return [String(v.DocumentID), v];
        })
      );
      rows.forEach(function (row) {
        var item = byId.get(recordKey(row)) || row;
        row._votes = self.members.map(function (m, i) {
          return item['Member' + voteSlot(i) + '_Vote'] || '';
        });
        row._final = item.FinalDecision;
      });
    });
  };
  DashboardViewModel.prototype.render = function () {
    var self = this;
    var count = this.filteredData.filter(function (r) {
      return !r._final;
    }).length;
    var msg = this.memberSlot
      ? 'Voting as ' + this.members[this.memberSlot.charCodeAt(0) - 65].name
      : 'Read only. No eligible committee slot.';
    var heads =
      this.config.columns
        .map(function (c) {
          return _sortHeader(c.field, c.label);
        })
        .join('') +
      this.members
        .map(function (m) {
          return '<th style="background:' + _esc(m.color) + '">' + _esc(m.name) + '</th>';
        })
        .join('');
    var rows = this.filteredData
      .map(function (row) {
        var cells = self.config.columns
          .map(function (c) {
            return _cell(row, c);
          })
          .join('');
        var votes = row._votes
          .map(function (v) {
            var icon = { Approve: 'check-circle-fill', Deny: 'x-circle-fill', Abstain: 'dash-circle-fill' }[
              v
            ];
            return '<td>' + (icon ? '<i class="bi bi-' + icon + '"></i> ' + _esc(v) : '—') + '</td>';
          })
          .join('');
        var buttons = row._final
          ? _esc(row._final)
          : ['Approve', 'Deny', 'Abstain']
              .map(function (v) {
                var type = { Approve: 'approve', Deny: 'deny', Abstain: 'info' }[v];
                return (
                  '<button type="button" class="vote-btn vote-' +
                  type +
                  '" style="width:auto" ' +
                  (self.memberSlot && recordKey(row) ? '' : 'disabled') +
                  ' onclick="dashboard.castVote(\'' +
                  _escJS(recordKey(row)) +
                  "','" +
                  v +
                  '\')">' +
                  v +
                  '</button>'
                );
              })
              .join(' ');
        return '<tr><td>' + _viewLink(row) + '</td>' + cells + votes + '<td>' + buttons + '</td></tr>';
      })
      .join('');
    document.getElementById('dashboardContent').innerHTML =
      '<div class="voting-user-bar">' +
      _esc(msg) +
      ' · Pending ' +
      count +
      '</div>' +
      '<div style="overflow-x:auto"><table class="data-table"><thead><tr><th>Document</th>' +
      heads +
      '<th>Your vote</th></tr></thead><tbody>' +
      rows +
      '</tbody></table></div>';
  };
  DashboardViewModel.prototype.castVote = function (key, choice) {
    var row = this.filteredData.find(function (r) {
      return recordKey(r) === key;
    });
    if (
      !this.memberSlot ||
      this.savingVote ||
      !row ||
      row._final ||
      !key ||
      !['Approve', 'Deny', 'Abstain'].includes(choice)
    )
      return;
    var self = this;
    this.savingVote = true;
    return saveRecord(castVoteIntegration, {
      DocumentID: key,
      MemberSlot: this.memberSlot,
      Vote: choice,
      Comment: ''
    })
      .then(function () {
        showToast('Vote recorded: ' + choice, 'success');
        return self.loadData();
      })
      .catch(function (e) {
        showToast('Vote not confirmed. ' + e.message, 'error');
      })
      .finally(function () {
        self.savingVote = false;
      });
  };
}
function generateVM_voting() {
    var members = State.styleConfig.committeeMembers || [];
    if (!members.length || members.length > 26) throw Error('Choose between 1 and 26 voting members.');
    return vmPreamble() + vmBaseClass() + '\nDashboardViewModel.prototype.members = ' +
        JSON.stringify(members) + ';\n' + runtimeSource(votingRuntime) + vmInit();
}
function generateVM_cards() {
  var sc = State.styleConfig;
  // Resolve field id -> SQL column alias (mirrors generateConfigJS). Without this the
  // cards read raw field ids and every card renders "Untitled"/"Unknown".
  var titleField = escapeJS(resolveFieldAlias(sc.cardTitleField) || 'Name');
  var statusField = escapeJS(resolveFieldAlias(sc.cardStatusField) || 'Status');
  var leadField = escapeJS(resolveFieldAlias(sc.cardLeadField) || 'Lead');
  var budgetField = sc.cardBudgetField ? escapeJS(resolveFieldAlias(sc.cardBudgetField)) : '';
  return vmPreamble() + vmBaseClass() + "\nDashboardViewModel.prototype.render = function() {\n    var container = document.getElementById('dashboardContent');\n    if (!container) return;\n    var statusCounts = Object.create(null);\n    this.filteredData.forEach(function(r) { var s = r['".concat(statusField, "']; if(s == null || s === '') s = 'Unknown'; statusCounts[s] = (statusCounts[s] || 0) + 1; });\n    var total = this.filteredData.length;\n    var statusColors = {'On Track':'#059669','At Risk':'#D97706','Delayed':'#DC2626','Complete':'#006747','Pending':'#6366f1','Approved':'#059669','Denied':'#DC2626'};\n\n    var statusList = Object.entries(statusCounts).map(function(e) {\n        return '<div style=\"display:flex;align-items:center;gap:8px;margin-bottom:4px;\">' +\n            '<div style=\"width:12px;height:12px;border-radius:50%;background:' + (statusColors[e[0]]||'#888') + ';\"></div>' +\n            '<span>' + _esc(e[0]) + ': <strong>' + e[1] + '</strong></span></div>';\n    }).join('');\n\n    var metricsHtml = '<div class=\"cards-metrics-row\">' +\n        '<div class=\"cards-metric-card\"><h6>Status Overview</h6><div class=\"cards-status-list\">' + statusList + '</div></div>' +\n        '<div class=\"cards-metric-card\"><h6>Total Items</h6><div style=\"font-size:2.5rem;font-weight:700;color:var(--text);\">' + total + '</div></div></div>';\n\n    var cardsHtml = '<div class=\"cards-grid\">' + this.filteredData.map(function(row) {\n        var title = row['").concat(titleField, "']; title = title == null || title === '' ? 'Untitled' : String(title);\n        var status = row['").concat(statusField, "']; status = status == null || status === '' ? 'Unknown' : String(status);\n        var lead = row['").concat(leadField, "']; lead = lead == null || lead === '' ? '' : String(lead);\n        ").concat(budgetField ? "var budget = row['".concat(budgetField, "'];") : "var budget = '';", "\n        var color = statusColors[status] || '#888';\n        return '<div class=\"item-card\"><div class=\"item-card-header\"><div><div class=\"item-card-title\">' + _esc(title) + '</div>' +\n            '<div class=\"item-card-meta\">' + (lead ? 'Lead: ' + _esc(lead) : '') + '</div></div>' +\n            '<span class=\"status-badge\" style=\"background:' + color + '15;color:var(--text);border:1px solid ' + color + '55;\">' + _esc(status) + '</span></div>' +\n            '<div class=\"item-card-body\">' + (budget != null && budget !== '' ? '<small style=\"color:var(--muted);\">Budget: ' + _esc(String(budget)) + '</small> ' : '') + (typeof _noteInput === 'function' ? _noteInput(row) : '') + (row.url ? _viewLink(row, { style: 'font-size:0.85rem;' }) : '') + '</div></div>';\n    }).join('') + '</div>';\n\n    container.innerHTML = metricsHtml + cardsHtml;\n};\n") + vmInit();
}
function generateVM_bulkActions() {
  var targets = State.styleConfig.reassignTargets || [];
  return vmPreamble() + vmBaseClass() + "\nDashboardViewModel.prototype.reassignTargets = ".concat(JSON.stringify(targets), ";\nDashboardViewModel.prototype.selectedItems = [];\n\nDashboardViewModel.prototype.render = function() {\n    var container = document.getElementById('dashboardContent');\n    if (!container) return;\n    var self = this;\n    this.selectedItems = []; // Every render creates an unchecked table.\n    var count = 0;\n\n    var targetsMenu = this.reassignTargets.map(function(t) { return '<a onclick=\"dashboard.bulkReassign(\\'' + _escJS(t) + '\\')\">' + _esc(t) + '</a>'; }).join('');\n    var actionBar = '<div class=\"action-bar\"><div class=\"action-bar-left\">' +\n        '<button class=\"btn btn-success\" onclick=\"dashboard.bulkAction(\\'approve\\')\" ' + (count===0?'disabled':'') + '><i class=\"bi bi-check-circle me-1\"></i>Bulk Approve (' + count + ')</button>' +\n        '<button class=\"btn btn-danger\" onclick=\"dashboard.bulkAction(\\'deny\\')\" ' + (count===0?'disabled':'') + '><i class=\"bi bi-x-circle me-1\"></i>Bulk Deny (' + count + ')</button>' +\n        '<div class=\"reassign-wrapper\"><button class=\"btn btn-info\" onclick=\"toggleReassignMenu()\"><i class=\"bi bi-arrow-repeat me-1\"></i>Log reassignment request</button>' +\n        '<div class=\"reassign-dropdown\" id=\"reassignMenu\" style=\"display:none;\">' + targetsMenu + '</div></div></div>' +\n        '<div class=\"action-bar-right\"><button class=\"btn btn-warning\" onclick=\"dashboard.exportSelected()\"><i class=\"bi bi-download me-1\"></i>Export Selected</button></div></div>';\n\n    var swimlanesHtml = this.config.swimlanes.map(function(sl) {\n        var rows = self.getRowsForSwimlane(sl);\n        return self.renderBulkSwimlane(sl, rows);\n    }).join('');\n\n    container.innerHTML = actionBar + swimlanesHtml;\n    if(!this.reassignTargets.length) container.querySelector('.reassign-wrapper').remove();\n};\n\nDashboardViewModel.prototype.renderBulkSwimlane = function(swimlane, rows) {\n    var self = this;\n    var colHeaders = this.config.columns.map(function(col) { return _sortHeader(col.field, col.label); }).join('');\n    var rowsHtml = rows.map(function(row) {\n        var id = recordKey(row);\n        var taskId = activeTask(row);\n        var cells = self.config.columns.map(function(col) { return _cell(row, col); }).join('');\n        return '<tr><td><input type=\"checkbox\" class=\"bulk-cb\" data-notsaved=\"true\" data-id=\"' + _esc(id) + '\" data-taskid=\"' + _esc(taskId) + '\" onchange=\"dashboard.updateSelection(this)\"></td>' + cells +\n            '<td><div class=\"row-action-dropdown\"><button class=\"btn btn-sm btn-secondary\" onclick=\"toggleRowMenu(this)\"><i class=\"bi bi-three-dots-vertical\"></i></button>' +\n            '<div class=\"row-action-menu\">' + _viewLink(row, { cls: '', icon: '', label: 'View Details' }) +\n            (taskId ? '<a onclick=\"dashboard.quickAction(\\'' + _escJS(taskId) + '\\',\\'approve\\')\">Quick Approve</a>' +\n            '<a onclick=\"dashboard.quickAction(\\'' + _escJS(taskId) + '\\',\\'deny\\')\">Quick Deny</a>' : '<a class=\"disabled\">No active task</a>') +\n            '</div></div></td></tr>';\n    }).join('');\n    return '<div class=\"swimlane\"><div class=\"swimlane-header\" onclick=\"toggleSwimlane(this)\">' +\n        '<i class=\"bi bi-chevron-down\"></i><span>' + _esc(swimlane.name) + '</span><span class=\"count\">' + rows.length + '</span></div>' +\n        '<div class=\"swimlane-content\"><table class=\"data-table\" style=\"min-width:1200px;\"><thead><tr><th style=\"width:40px;\"><input type=\"checkbox\" data-notsaved=\"true\" onchange=\"dashboard.toggleAllBulk(this)\"></th>' +\n        colHeaders + '<th>Actions</th></tr></thead><tbody>' + rowsHtml + '</tbody></table></div></div>';\n};\n\n") + runtimeSource(bulkRuntime) + vmExportFn() + vmInit();
}

function safeName(title) {
  if (!title) return 'Dashboard';
  return title.replace(/[^a-zA-Z0-9_ ]/g, '').replace(/ +/g, '_').substring(0, 50) || 'Dashboard';
}
// escapeSQL() is defined in wizard-demo.js (loaded first) - single source of truth
function needsWriteBack() {
  var s = State.selectedStyle;
  // Styles that need on-prem write-back SQL (stored procedures via Hybrid Server)
  // workflow-actions and bulk-actions now use Central Flow API directly (cloud-only).
  // Bulk-actions still needs write-back if reassign targets are configured (requires Hybrid Server).
  return s === 'claims' || s === 'committee-voting' || needsReassignWriteBack() || (State.notesConfig && State.notesConfig.enabled);
}
function needsReassignWriteBack() {
  return State.selectedStyle === 'bulk-actions' && State.styleConfig && State.styleConfig.reassignTargets && State.styleConfig.reassignTargets.length > 0;
}
function generateSchemaSQL() {
  var s = State.selectedStyle;
  var sql = '';
  // Prepend USE [database] if the user specified their integration database
  var dbName = (State.hybridConfig && State.hybridConfig.databaseName) ? State.hybridConfig.databaseName.trim() : '';
  if (dbName) {
    sql += 'USE [' + dbName.replace(/[\[\]]/g, '') + ']\nGO\n\n';
  }
  if (s === 'claims') sql += generateSchema_claims();
  else if (s === 'committee-voting') sql += generateSchema_voting();
  // workflow-actions: no schema needed (uses Central Flow API directly)
  // bulk-actions: only generate reassign tracking schema if reassign targets configured
  else if (s === 'bulk-actions' && needsReassignWriteBack()) sql += generateSchema_bulkReassign();
  // Notes schema appended to any style (cross-cutting feature)
  if (State.notesConfig && State.notesConfig.enabled) {
    sql += generateSchema_notes();
  }
  return sql;
}
function generateSchema_claims() {
  var n = safeName(State.dashboardTitle || State.sourceName || 'Dashboard');
  var sql = '';
  sql += '-- ============================================\n';
  sql += '-- ' + escapeSQL(State.dashboardTitle || 'Dashboard').replace(/[\r\n]/g, ' ') + ' - Claims System Schema\n';
  sql += '-- Generated by Dashboard Builder Wizard\n';
  sql += '-- Requires: On-prem SQL Server via Hybrid Connection\n';
  sql += '-- ============================================\n\n';
  sql += 'IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = \'' + n + '_Claims\')\n';
  sql += 'BEGIN\n';
  sql += '    CREATE TABLE [dbo].[' + n + '_Claims] (\n';
  sql += '        [ClaimID] INT PRIMARY KEY IDENTITY(1,1),\n';
  sql += '        [FormID] VARCHAR(50) NOT NULL,\n';
  sql += '        [ClaimedBy] NVARCHAR(100) NULL,\n';
  sql += '        [ClaimedDate] DATETIME NULL,\n';
  sql += '        [UnclaimedDate] DATETIME NULL,\n';
  sql += '        [Status] VARCHAR(20) DEFAULT \'Active\'\n';
  sql += '    )\n';
  sql += '    CREATE INDEX IX_' + n + '_Claims_FormID ON [dbo].[' + n + '_Claims]([FormID])\n';
  sql += '    CREATE INDEX IX_' + n + '_Claims_Status ON [dbo].[' + n + '_Claims]([Status])\n';
  sql += '    PRINT \'Created table: ' + n + '_Claims\'\n';
  sql += 'END\nGO\n\n';
  sql += 'IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = \'' + n + '_ClaimsAudit\')\n';
  sql += 'BEGIN\n';
  sql += '    CREATE TABLE [dbo].[' + n + '_ClaimsAudit] (\n';
  sql += '        [LogID] INT PRIMARY KEY IDENTITY(1,1),\n';
  sql += '        [FormID] VARCHAR(50) NULL,\n';
  sql += '        [Action] VARCHAR(20) NULL,\n';
  sql += '        [PerformedBy] NVARCHAR(100) NULL,\n';
  sql += '        [PerformedDate] DATETIME DEFAULT GETDATE()\n';
  sql += '    )\n';
  sql += '    CREATE INDEX IX_' + n + '_ClaimsAudit_FormID ON [dbo].[' + n + '_ClaimsAudit]([FormID])\n';
  sql += '    PRINT \'Created table: ' + n + '_ClaimsAudit\'\n';
  sql += 'END\nGO\n\n';
  sql += "IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id = OBJECT_ID('dbo." + n + "_Claims') AND name = 'UX_" + n + "_Active')\n";
  sql += "    CREATE UNIQUE INDEX UX_" + n + "_Active ON dbo.[" + n + "_Claims](FormID) WHERE Status = 'Active'\nGO\n";
  sql += 'CREATE OR ALTER PROCEDURE [dbo].[sp_' + n + '_ClaimItem]\n';
  sql += '    @FormID VARCHAR(50),\n';
  sql += '    @ClaimedBy NVARCHAR(100)\n';
  sql += 'AS\nBEGIN\n    SET NOCOUNT ON;\n\n';
  sql += '    IF NULLIF(LTRIM(RTRIM(@ClaimedBy)), \'\') IS NULL BEGIN SELECT \'{"success":false,"error":"Missing user"}\' AS response RETURN END\n    IF EXISTS (SELECT 1 FROM [dbo].[' + n + '_Claims] WHERE [FormID] = @FormID AND [Status] = \'Active\')\n';
  sql += '    BEGIN\n';
  sql += '        SELECT \'{"success": false, "error": "Item already claimed"}\' AS response\n';
  sql += '        RETURN\n';
  sql += '    END\n\n';
  sql += '    INSERT INTO [dbo].[' + n + '_Claims] ([FormID], [ClaimedBy], [ClaimedDate], [Status])\n';
  sql += '    VALUES (@FormID, @ClaimedBy, GETDATE(), \'Active\')\n\n';
  sql += '    INSERT INTO [dbo].[' + n + '_ClaimsAudit] ([FormID], [Action], [PerformedBy])\n';
  sql += '    VALUES (@FormID, \'Claim\', @ClaimedBy)\n\n';
  sql += '    SELECT \'{"success": true, "message": "Item claimed"}\' AS response\n';
  sql += 'END\nGO\n\n';
  sql += 'CREATE OR ALTER PROCEDURE [dbo].[sp_' + n + '_UnclaimItem]\n';
  sql += '    @FormID VARCHAR(50),\n';
  sql += '    @ClaimedBy NVARCHAR(100)\n';
  sql += 'AS\nBEGIN\n    SET NOCOUNT ON;\n\n';
  sql += '    UPDATE [dbo].[' + n + '_Claims]\n';
  sql += '    SET [UnclaimedDate] = GETDATE(), [Status] = \'Released\'\n';
  sql += '    WHERE [FormID] = @FormID AND [Status] = \'Active\' AND [ClaimedBy]=@ClaimedBy\n';
  sql += '    IF @@ROWCOUNT=0 BEGIN SELECT \'{"success":false,"error":"No matching active claim"}\' AS response RETURN END\n';
  sql += '    INSERT INTO [dbo].[' + n + '_ClaimsAudit] ([FormID], [Action], [PerformedBy])\n';
  sql += '    VALUES (@FormID, \'Unclaim\', @ClaimedBy)\n\n';
  sql += '    SELECT \'{"success": true, "message": "Item released"}\' AS response\n';
  sql += 'END\nGO\n\n';
  sql += 'CREATE OR ALTER PROCEDURE [dbo].[sp_' + n + '_GetClaimsStatus] @ErpId NVARCHAR(100)\nAS\nBEGIN\n    SET NOCOUNT ON;\n\n';
  sql += '    SELECT [ClaimID], [FormID], [ClaimedBy], [ClaimedDate], [Status], CASE WHEN [ClaimedBy]=@ErpId THEN 1 ELSE 0 END AS IsMine\n';
  sql += '    FROM [dbo].[' + n + '_Claims] WHERE [Status] = \'Active\'\n';
  sql += 'END\nGO\n\n';
  return sql;
}
function generateSchema_voting() {
  var n = safeName(State.dashboardTitle || State.sourceName || 'Dashboard');
  var members = State.styleConfig.committeeMembers || [];
  var letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  var sql = '';
  sql += '-- ============================================\n';
  sql += '-- ' + escapeSQL(State.dashboardTitle || 'Dashboard').replace(/[\r\n]/g, ' ') + ' - Committee Voting Schema\n';
  sql += '-- Generated by Dashboard Builder Wizard\n';
  sql += '-- Committee Members: ' + members.length + '\n';
  sql += '-- Requires: On-prem SQL Server via Hybrid Connection\n';
  sql += '-- ============================================\n\n';
  sql += 'IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = \'' + n + '_Votes\')\nBEGIN\n';
  sql += '    CREATE TABLE [dbo].[' + n + '_Votes] (\n';
  sql += '        [VoteID] INT PRIMARY KEY IDENTITY(1,1),\n';
  sql += '        [DocumentID] VARCHAR(50) NOT NULL,\n';
  for (var i = 0; i < members.length; i++) {
    var L = letters.charAt(i);
    sql += '        [Member' + L + '_Vote] VARCHAR(10) NULL,\n';
    sql += '        [Member' + L + '_VotedBy] NVARCHAR(100) NULL,\n';
    sql += '        [Member' + L + '_Timestamp] DATETIME NULL,\n';
    sql += '        [Member' + L + '_Comment] NVARCHAR(500) NULL,\n';
  }
  sql += '        [VotesComplete] INT DEFAULT 0,\n';
  var appParts = [];
  var denyParts = [];
  var completeParts = [];
  for (var i = 0; i < members.length; i++) {
    var L = letters.charAt(i);
    appParts.push('(CASE WHEN [Member' + L + '_Vote] = \'Approve\' THEN 1 ELSE 0 END)');
    denyParts.push('(CASE WHEN [Member' + L + '_Vote] = \'Deny\' THEN 1 ELSE 0 END)');
    completeParts.push('(CASE WHEN [Member' + L + '_Vote] IS NOT NULL THEN 1 ELSE 0 END)');
  }
  sql += '        [ApproveCount] AS (' + appParts.join(' + ') + ') PERSISTED,\n';
  sql += '        [DenyCount] AS (' + denyParts.join(' + ') + ') PERSISTED,\n';
  sql += '        [FinalDecision] VARCHAR(10) NULL,\n';
  sql += '        [FinalDecisionBy] NVARCHAR(100) NULL,\n';
  sql += '        [FinalDecisionDate] DATETIME NULL,\n';
  sql += '        [FinalDecisionComment] NVARCHAR(500) NULL,\n';
  sql += '        [CreatedDate] DATETIME DEFAULT GETDATE(),\n';
  sql += '        [ModifiedDate] DATETIME DEFAULT GETDATE()\n';
  for (var i = 0; i < members.length; i++) {
    var L = letters.charAt(i);
    sql += '        ,CONSTRAINT CK_' + n + '_M' + L + ' CHECK ([Member' + L + '_Vote] IN (\'Approve\',\'Deny\',\'Abstain\') OR [Member' + L + '_Vote] IS NULL)\n';
  }
  sql += '    )\n';
  sql += '    -- Unique item index installed below for both new and existing tables\n';
  sql += '    PRINT \'Created table: ' + n + '_Votes\'\n';
  sql += 'END\nGO\n\n';
  sql += "IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE object_id=OBJECT_ID('dbo." + n + "_Votes') AND name='UX_" + n + "_Votes_DocID')\n";
  sql += "    CREATE UNIQUE INDEX UX_" + n + "_Votes_DocID ON dbo.[" + n + "_Votes](DocumentID)\nGO\n";
  sql += 'IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = \'' + n + '_Members\')\nBEGIN\n';
  sql += '    CREATE TABLE [dbo].[' + n + '_Members] (\n';
  sql += '        [MemberID] INT PRIMARY KEY IDENTITY(1,1),\n';
  sql += '        [MemberSlot] VARCHAR(10) NOT NULL,\n';
  sql += '        [Username] NVARCHAR(100) NULL,\n';
  sql += '        [DisplayName] NVARCHAR(100) NULL,\n';
  sql += '        [Email] NVARCHAR(100) NULL,\n';
  sql += '        [IsChair] BIT DEFAULT 0,\n';
  sql += '        [IsActive] BIT DEFAULT 1\n';
  sql += '    )\n';
  sql += '    CREATE UNIQUE INDEX IX_' + n + '_Members_Slot ON [dbo].[' + n + '_Members]([MemberSlot])\n\n';
  sql += '    -- Seed placeholder data (update Username/Email before use)\n';
  for (var i = 0; i < members.length; i++) {
    var L = letters.charAt(i);
    var mName = escapeSQL(members[i].name || 'Member ' + L);
    sql += '    INSERT INTO [dbo].[' + n + '_Members] ([MemberSlot],[DisplayName],[IsChair],[IsActive]) VALUES (\'' + L + '\',\'' + mName + '\',' + (i === 0 ? '1' : '0') + ',1)\n';
  }
  sql += '    PRINT \'Created table: ' + n + '_Members\'\n';
  sql += 'END\nGO\n\n';
  sql += 'IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = \'' + n + '_VoteHistory\')\nBEGIN\n';
  sql += '    CREATE TABLE [dbo].[' + n + '_VoteHistory] (\n';
  sql += '        [HistoryID] INT PRIMARY KEY IDENTITY(1,1),\n';
  sql += '        [VoteID] INT NULL,\n';
  sql += '        [DocumentID] VARCHAR(50) NULL,\n';
  sql += '        [Action] VARCHAR(50) NULL,\n';
  sql += '        [MemberSlot] VARCHAR(10) NULL,\n';
  sql += '        [OldValue] VARCHAR(50) NULL,\n';
  sql += '        [NewValue] VARCHAR(50) NULL,\n';
  sql += '        [PerformedBy] NVARCHAR(100) NULL,\n';
  sql += '        [PerformedDate] DATETIME DEFAULT GETDATE()\n';
  sql += '    )\n';
  sql += '    CREATE INDEX IX_' + n + '_VoteHist_DocID ON [dbo].[' + n + '_VoteHistory]([DocumentID])\n';
  sql += '    PRINT \'Created table: ' + n + '_VoteHistory\'\n';
  sql += 'END\nGO\n\n';
  sql += 'CREATE OR ALTER PROCEDURE [dbo].[sp_' + n + '_CastVote]\n';
  sql += '    @DocumentID VARCHAR(50),\n    @MemberSlot VARCHAR(10),\n    @Vote VARCHAR(10),\n';
  sql += '    @VotedBy NVARCHAR(100),\n    @Comment NVARCHAR(500) = NULL\n';
  sql += 'AS\nBEGIN\n    SET NOCOUNT ON;\n';
  sql += '    DECLARE @VoteID INT, @OldVote VARCHAR(10), @SQL NVARCHAR(MAX)\n\n';
  sql += "    DECLARE @ResolvedSlot VARCHAR(10)\n";
  sql += "    SELECT @ResolvedSlot=MIN(MemberSlot) FROM dbo.[" + n + "_Members] WHERE Username=@VotedBy AND IsActive=1 HAVING COUNT(*)=1\n";
  sql += "    IF NULLIF(LTRIM(RTRIM(@VotedBy)), '') IS NULL OR @ResolvedSlot IS NULL OR @MemberSlot IS NULL OR @MemberSlot<>@ResolvedSlot OR @ResolvedSlot NOT LIKE '[A-Z]' OR @Vote IS NULL OR @Vote NOT IN ('Approve','Deny','Abstain')\n";
  sql += "    BEGIN SELECT '{\"success\":false,\"error\":\"Invalid voter or choice\"}' AS response RETURN END\n";
  sql += "    SET @MemberSlot=@ResolvedSlot\n    SET XACT_ABORT ON\n    BEGIN TRANSACTION\n";
  sql += "    IF EXISTS (SELECT 1 FROM dbo.[" + n + "_Votes] WITH (UPDLOCK,HOLDLOCK) WHERE DocumentID=@DocumentID AND FinalDecision IS NOT NULL)\n";
  sql += "    BEGIN ROLLBACK TRANSACTION; SELECT '{\"success\":false,\"error\":\"Voting closed\"}' AS response RETURN END\n";
  sql += '    -- Auto-create vote record if not exists\n';
  sql += '    IF NOT EXISTS (SELECT 1 FROM [dbo].[' + n + '_Votes] WHERE [DocumentID] = @DocumentID)\n';
  sql += '        INSERT INTO [dbo].[' + n + '_Votes] ([DocumentID]) VALUES (@DocumentID)\n\n';
  sql += '    SELECT @VoteID = [VoteID] FROM [dbo].[' + n + '_Votes] WHERE [DocumentID] = @DocumentID\n\n';
  sql += '    -- Get old vote for audit\n';
  sql += '    SET @SQL = N\'SELECT @OldVote = [Member\' + @MemberSlot + \'_Vote] FROM [dbo].[' + n + '_Votes] WHERE [VoteID] = @VoteID\'\n';
  sql += '    EXEC sp_executesql @SQL, N\'@VoteID INT, @OldVote VARCHAR(10) OUTPUT\', @VoteID, @OldVote OUTPUT\n\n';
  sql += '    -- Update vote\n';
  sql += '    SET @SQL = N\'UPDATE [dbo].[' + n + '_Votes] SET \' +\n';
  sql += '        N\'[Member\' + @MemberSlot + \'_Vote] = @Vote, \' +\n';
  sql += '        N\'[Member\' + @MemberSlot + \'_VotedBy] = @VotedBy, \' +\n';
  sql += '        N\'[Member\' + @MemberSlot + \'_Timestamp] = GETDATE(), \' +\n';
  sql += '        N\'[Member\' + @MemberSlot + \'_Comment] = @Comment, \' +\n';
  sql += '        N\'[ModifiedDate] = GETDATE() WHERE [VoteID] = @VoteID\'\n';
  sql += '    EXEC sp_executesql @SQL, N\'@Vote VARCHAR(10), @VotedBy NVARCHAR(100), @Comment NVARCHAR(500), @VoteID INT\',\n';
  sql += '        @Vote, @VotedBy, @Comment, @VoteID\n\n';
  sql += '    -- Recalculate VotesComplete\n';
  sql += '    UPDATE [dbo].[' + n + '_Votes] SET [VotesComplete] = (' + completeParts.join(' + ') + ')\n';
  sql += '    WHERE [VoteID] = @VoteID\n\n';
  sql += '    -- Audit\n';
  sql += '    INSERT INTO [dbo].[' + n + '_VoteHistory] ([VoteID],[DocumentID],[Action],[MemberSlot],[OldValue],[NewValue],[PerformedBy])\n';
  sql += '    VALUES (@VoteID, @DocumentID, CASE WHEN @OldVote IS NULL THEN \'VoteCast\' ELSE \'VoteChanged\' END, @MemberSlot, @OldVote, @Vote, @VotedBy)\n    COMMIT TRANSACTION\n\n';
  sql += '    SELECT \'{"success": true}\' AS response\n';
  sql += 'END\nGO\n\n';
  sql += 'CREATE OR ALTER PROCEDURE [dbo].[sp_' + n + '_FinalDecision]\n';
  sql += '    @DocumentID VARCHAR(50),\n    @Decision VARCHAR(10),\n    @DecisionBy NVARCHAR(100),\n    @Comment NVARCHAR(500) = NULL\n';
  sql += 'AS\nBEGIN\n    SET NOCOUNT ON;\n';
  sql += "    IF NULLIF(LTRIM(RTRIM(@DecisionBy)), '') IS NULL OR (SELECT COUNT(*) FROM dbo.[" + n + "_Members] WHERE Username=@DecisionBy AND IsActive=1) <> 1 OR NOT EXISTS (SELECT 1 FROM dbo.[" + n + "_Members] WHERE Username=@DecisionBy AND IsActive=1 AND IsChair=1) BEGIN SELECT '{\"success\":false,\"error\":\"Chair required\"}' AS response RETURN END\n";
  sql += "    IF @Decision IS NULL OR @Decision NOT IN ('Approve','Deny') BEGIN SELECT '{\"success\":false,\"error\":\"Invalid decision\"}' AS response RETURN END\n";
  sql += '    DECLARE @VoteID INT, @VotesComplete INT\n\n';
  sql += '    SELECT @VoteID = [VoteID], @VotesComplete = [VotesComplete] FROM [dbo].[' + n + '_Votes] WHERE [DocumentID] = @DocumentID\n\n';
  sql += '    IF @VoteID IS NULL BEGIN SELECT \'{"success": false, "error": "Vote record not found"}\' AS response RETURN END\n';
  sql += '    IF @VotesComplete < ' + members.length + ' BEGIN SELECT \'{"success": false, "error": "Not all members have voted"}\' AS response RETURN END\n\n';
  sql += '    SET XACT_ABORT ON\n    BEGIN TRANSACTION\n';
  sql += '    UPDATE [dbo].[' + n + '_Votes] SET [FinalDecision] = @Decision, [FinalDecisionBy] = @DecisionBy,\n';
  sql += '        [FinalDecisionDate] = GETDATE(), [FinalDecisionComment] = @Comment, [ModifiedDate] = GETDATE()\n';
  sql += '    WHERE [VoteID] = @VoteID AND [FinalDecision] IS NULL AND [VotesComplete] = ' + members.length + '\n';
  sql += "    IF @@ROWCOUNT <> 1 BEGIN ROLLBACK TRANSACTION; SELECT '{\"success\":false,\"error\":\"Decision no longer available\"}' AS response RETURN END\n";
  sql += '    INSERT INTO [dbo].[' + n + '_VoteHistory] ([VoteID],[DocumentID],[Action],[NewValue],[PerformedBy])\n';
  sql += '    VALUES (@VoteID, @DocumentID, \'FinalDecision\', @Decision, @DecisionBy)\n    COMMIT TRANSACTION\n\n';
  sql += '    SELECT \'{"success": true}\' AS response\n';
  sql += 'END\nGO\n\n';
  sql += 'CREATE OR ALTER PROCEDURE [dbo].[sp_' + n + '_GetDashboard]\n    @StatusFilter VARCHAR(20) = NULL\nAS\nBEGIN\n    SET NOCOUNT ON;\n\n';
  sql += '    SELECT *, CASE\n';
  sql += '        WHEN [FinalDecision] IS NOT NULL THEN \'Completed\'\n';
  sql += '        WHEN [VotesComplete] = ' + members.length + ' THEN \'Ready for Decision\'\n';
  sql += '        WHEN [VotesComplete] > 0 THEN \'In Progress\'\n';
  sql += '        ELSE \'Pending\'\n';
  sql += '    END AS [DashboardStatus],\n';
  sql += '    CAST([ApproveCount] AS VARCHAR) + \' Approve, \' + CAST([DenyCount] AS VARCHAR) + \' Deny\' AS [VoteSummary]\n';
  sql += '    FROM [dbo].[' + n + '_Votes]\n';
  sql += '    ORDER BY [ModifiedDate] DESC\n';
  sql += 'END\nGO\n\n';
  sql += 'CREATE OR ALTER PROCEDURE [dbo].[sp_' + n + '_GetUserInfo]\n    @Username NVARCHAR(100), @DocumentID VARCHAR(50)\nAS\nBEGIN\n    SET NOCOUNT ON;\n';
  sql += '    DECLARE @MemberSlot VARCHAR(10), @IsChair BIT, @CurrentVote VARCHAR(10), @SQL NVARCHAR(MAX)\n\n';
  sql += '    SELECT @MemberSlot = [MemberSlot], @IsChair = [IsChair] FROM [dbo].[' + n + '_Members] WHERE NULLIF(LTRIM(RTRIM(@Username)), \'\') IS NOT NULL AND [Username] = @Username AND [IsActive] = 1 AND (SELECT COUNT(*) FROM dbo.[' + n + '_Members] WHERE Username=@Username AND IsActive=1)=1\n\n';
  sql += '    -- @MemberSlot comes from Members table lookup (trusted), but validate anyway\n';
  sql += '    IF @MemberSlot IS NOT NULL AND @MemberSlot LIKE \'[A-Z]\' BEGIN\n';
  sql += '        SET @SQL = N\'SELECT @CV = [Member\' + @MemberSlot + \'_Vote] FROM [dbo].[' + n + '_Votes] WHERE [DocumentID] = @DocID\'\n';
  sql += '        EXEC sp_executesql @SQL, N\'@DocID VARCHAR(50), @CV VARCHAR(10) OUTPUT\', @DocumentID, @CurrentVote OUTPUT\n';
  sql += '    END\n\n';
  sql += '    SELECT CASE WHEN @MemberSlot IS NOT NULL THEN 1 ELSE 0 END AS [CanVote],\n';
  sql += '        ISNULL(@IsChair,0) AS [IsChair], @MemberSlot AS [MemberSlot], @CurrentVote AS [CurrentVote]\n';
  sql += 'END\nGO\n\n';
  return sql;
}
// generateSchema_workflowActions: No longer needed. Workflow actions now use
// the Central Flow API directly (Lock + PutWorkQueue). No on-prem SQL required.
function generateSchema_workflowActions() {
  return '-- Workflow Actions: No SQL schema required.\n-- Actions use the Etrieve Central Flow API directly (cloud-only).\n-- See: /flow/api/WorkQueue/Lock and /flow/api/WorkQueue/PutWorkQueue\n\n';
}
// Simplified schema for bulk-actions reassign feature only (approve/deny use Central API)
function generateSchema_bulkReassign() {
  var n = safeName(State.dashboardTitle || State.sourceName || 'Dashboard');
  var sql = '';
  sql += '-- ============================================\n';
  sql += '-- ' + escapeSQL(State.dashboardTitle || 'Dashboard').replace(/[\r\n]/g, ' ') + ' - Bulk Reassign Schema\n';
  sql += '-- Generated by Dashboard Builder Wizard\n';
  sql += '-- NOTE: Approve/Deny use Central Flow API (no SQL needed).\n';
  sql += '-- This schema is ONLY for the Reassign feature.\n';
  sql += '-- Requires: On-prem SQL Server via Hybrid Connection\n';
  sql += '-- ============================================\n\n';
  sql += 'IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = \'' + n + '_Decisions\')\nBEGIN\n';
  sql += '    CREATE TABLE [dbo].[' + n + '_Decisions] (\n';
  sql += '        [DecisionID] INT PRIMARY KEY IDENTITY(1,1),\n';
  sql += '        [FormID] VARCHAR(50) NOT NULL,\n';
  sql += '        [Decision] VARCHAR(20) NOT NULL,\n';
  sql += '        [ReassignTarget] NVARCHAR(100) NULL,\n';
  sql += '        [DecidedBy] NVARCHAR(100) NULL,\n';
  sql += '        [DecidedDate] DATETIME DEFAULT GETDATE(),\n';
  sql += '        [Comment] NVARCHAR(500) NULL\n';
  sql += '    )\n';
  sql += '    CREATE INDEX IX_' + n + '_Dec_FormID ON [dbo].[' + n + '_Decisions]([FormID])\n';
  sql += '    PRINT \'Created table: ' + n + '_Decisions\'\n';
  sql += 'END\nGO\n\n';
  sql += 'CREATE OR ALTER PROCEDURE [dbo].[sp_' + n + '_BulkDecision]\n';
  sql += '    @FormIDs NVARCHAR(MAX), @Decision VARCHAR(20), @DecidedBy NVARCHAR(100),\n';
  sql += '    @ReassignTarget NVARCHAR(100) = NULL, @Comment NVARCHAR(500) = NULL\n';
  sql += 'AS\nBEGIN\n    SET NOCOUNT ON;\n    DECLARE @Count INT = 0\n\n';
  sql += "    IF NULLIF(LTRIM(RTRIM(@DecidedBy)), '') IS NULL BEGIN SELECT '{\"success\":false,\"error\":\"Missing user\"}' AS response RETURN END\n";
  sql += "    IF @Decision IS NULL OR @Decision <> 'Reassign' OR NULLIF(LTRIM(RTRIM(@ReassignTarget)), '') IS NULL BEGIN SELECT '{\"success\":false,\"error\":\"Invalid request\"}' AS response RETURN END\n";
  sql += '    DECLARE @ID VARCHAR(50)\n';
  sql += '    DECLARE cur CURSOR FOR SELECT LTRIM(RTRIM(value)) FROM STRING_SPLIT(@FormIDs, \',\') WHERE LTRIM(RTRIM(value)) <> \'\'\n';
  sql += '    OPEN cur FETCH NEXT FROM cur INTO @ID\n';
  sql += '    WHILE @@FETCH_STATUS = 0 BEGIN\n';
  sql += '        IF EXISTS (SELECT 1 FROM [dbo].[' + n + '_Decisions] WHERE [FormID] = @ID)\n';
  sql += '            UPDATE [dbo].[' + n + '_Decisions] SET [Decision]=@Decision,[ReassignTarget]=@ReassignTarget,[DecidedBy]=@DecidedBy,[DecidedDate]=GETDATE(),[Comment]=@Comment WHERE [FormID]=@ID\n';
  sql += '        ELSE\n';
  sql += '            INSERT INTO [dbo].[' + n + '_Decisions] ([FormID],[Decision],[ReassignTarget],[DecidedBy],[Comment]) VALUES (@ID,@Decision,@ReassignTarget,@DecidedBy,@Comment)\n';
  sql += '        SET @Count = @Count + 1\n';
  sql += '        FETCH NEXT FROM cur INTO @ID\n';
  sql += '    END\n    CLOSE cur DEALLOCATE cur\n\n';
  sql += '    SELECT \'{"success": true, "count": \' + CAST(@Count AS VARCHAR) + \'}\' AS response\n';
  sql += 'END\nGO\n\n';
  return sql;
}
// generateSchema_bulkActions: Removed. Approve/Deny now use Central Flow API.
// Replaced by generateSchema_bulkReassign() for the optional Reassign feature.
function generateSchema_notes() {
  var n = safeName(State.dashboardTitle || State.sourceName || 'Dashboard');
  var label = (State.notesConfig && State.notesConfig.columnLabel) || 'Notes';
  var sql = '';
  sql += '-- ============================================\n';
  sql += '-- ' + escapeSQL(State.dashboardTitle || 'Dashboard').replace(/[\r\n]/g, ' ') + ' - ' + escapeSQL(label) + ' System Schema\n';
  sql += '-- Generated by Dashboard Builder Wizard\n';
  sql += '-- Requires: On-prem SQL Server via Hybrid Connection\n';
  sql += '-- ============================================\n\n';
  sql += 'IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = \'' + n + '_Notes\')\n';
  sql += 'BEGIN\n';
  sql += '    CREATE TABLE [dbo].[' + n + '_Notes] (\n';
  sql += '        [NoteID] INT PRIMARY KEY IDENTITY(1,1),\n';
  sql += '        [ItemID] VARCHAR(50) NOT NULL,\n';
  sql += '        [NoteText] NVARCHAR(2000) NULL,\n';
  sql += '        [UpdatedBy] NVARCHAR(100) NULL,\n';
  sql += '        [UpdatedDate] DATETIME DEFAULT GETDATE()\n';
  sql += '    )\n';
  sql += '    CREATE UNIQUE INDEX IX_' + n + '_Notes_ItemID ON [dbo].[' + n + '_Notes]([ItemID])\n';
  sql += '    PRINT \'Created table: ' + n + '_Notes\'\n';
  sql += 'END\nGO\n\n';
  sql += 'CREATE OR ALTER PROCEDURE [dbo].[sp_' + n + '_SaveNote]\n';
  sql += '    @ItemID VARCHAR(50),\n';
  sql += '    @NoteText NVARCHAR(2000),\n';
  sql += '    @UpdatedBy NVARCHAR(100)\n';
  sql += 'AS\nBEGIN\n    SET NOCOUNT ON;\n\n';
  sql += "    IF NULLIF(LTRIM(RTRIM(@UpdatedBy)), '') IS NULL BEGIN SELECT '{\"success\":false,\"error\":\"Missing user\"}' AS response RETURN END\n";
  sql += '    IF EXISTS (SELECT 1 FROM [dbo].[' + n + '_Notes] WHERE [ItemID] = @ItemID)\n';
  sql += '        UPDATE [dbo].[' + n + '_Notes]\n';
  sql += '        SET [NoteText] = @NoteText, [UpdatedBy] = @UpdatedBy, [UpdatedDate] = GETDATE()\n';
  sql += '        WHERE [ItemID] = @ItemID\n';
  sql += '    ELSE\n';
  sql += '        INSERT INTO [dbo].[' + n + '_Notes] ([ItemID], [NoteText], [UpdatedBy])\n';
  sql += '        VALUES (@ItemID, @NoteText, @UpdatedBy)\n\n';
  sql += '    SELECT \'{"success": true}\' AS response\n';
  sql += 'END\nGO\n\n';
  sql += 'CREATE OR ALTER PROCEDURE [dbo].[sp_' + n + '_GetNotes]\nAS\nBEGIN\n    SET NOCOUNT ON;\n\n';
  sql += '    SELECT [NoteID], [ItemID], [NoteText], [UpdatedBy], [UpdatedDate]\n';
  sql += '    FROM [dbo].[' + n + '_Notes]\n';
  sql += 'END\nGO\n\n';
  return sql;
}
function generateIntegrationInstructions() {
  var n = safeName(State.dashboardTitle || State.sourceName || "Dashboard");
  var s = State.selectedStyle;
  var instructions = [];
  if (s === 'claims') {
    instructions.push({
      name: n + '_ClaimItem',
      method: 'ADD',
      sql: 'EXEC sp_' + n + '_ClaimItem @FormID, @ErpId',
      desc: 'Claim an item (called by Claim button)'
    });
    instructions.push({
      name: n + '_UnclaimItem',
      method: 'ADD',
      sql: 'EXEC sp_' + n + '_UnclaimItem @FormID, @ErpId',
      desc: 'Release a claim (called by Unclaim button)'
    });
    instructions.push({
      name: n + '_GetClaims',
      method: 'GET',
      sql: 'EXEC sp_' + n + '_GetClaimsStatus @ErpId',
      desc: 'Read active claims (join with form data)'
    });
  } else if (s === 'committee-voting') {
    instructions.push({
      name: n + '_CastVote',
      method: 'ADD',
      sql: 'EXEC sp_' + n + '_CastVote @DocumentID, @MemberSlot, @Vote, @ErpId, @Comment',
      desc: 'Cast or change a vote'
    });
    instructions.push({
      name: n + '_FinalDecision',
      method: 'ADD',
      sql: 'EXEC sp_' + n + '_FinalDecision @DocumentID, @Decision, @ErpId, @Comment',
      desc: 'Submit final decision (Chair only)'
    });
    instructions.push({
      name: n + '_GetDashboard',
      method: 'GET',
      sql: 'EXEC sp_' + n + '_GetDashboard',
      desc: 'Read dashboard data with vote status'
    });
    instructions.push({
      name: n + '_GetUserInfo',
      method: 'GET',
      sql: 'EXEC sp_' + n + '_GetUserInfo @ErpId, @DocumentID',
      desc: 'Check if user can vote and their current vote'
    });
  } else if (s === 'workflow-actions') {
    // No write-back integrations needed - uses Central Flow API directly
  } else if (s === 'bulk-actions') {
    // Approve/Deny use Central Flow API. Only reassign needs Hybrid Server.
    if (State.styleConfig && State.styleConfig.reassignTargets && State.styleConfig.reassignTargets.length > 0) {
      instructions.push({
        name: n + '_BulkDecision',
        method: 'ADD',
        sql: 'EXEC sp_' + n + '_BulkDecision @FormIDs, @Decision, @ErpId, @ReassignTarget, @Comment',
        desc: 'Record bulk reassign decisions (Hybrid Server only)'
      });
    }
  }
  // Notes integrations (cross-cutting, appended to any style)
  if (State.notesConfig && State.notesConfig.enabled) {
    instructions.push({
      name: n + '_SaveNote',
      method: 'ADD',
      sql: 'EXEC sp_' + n + '_SaveNote @ItemID, @NoteText, @ErpId',
      desc: 'Save or update a note (UPSERT by ItemID)'
    });
    instructions.push({
      name: n + '_GetNotes',
      method: 'GET',
      sql: 'EXEC sp_' + n + '_GetNotes',
      desc: 'Read all notes (merged client-side)'
    });
  }
  return instructions;
}
function renderStyleStep() {
  var categories = ['Basic', 'Advanced', 'Specialized'];

  var html = '<div class="step-description">' +
      '<p><i class="bi bi-lightbulb" style="color:var(--accent);margin-right:8px;"></i>' +
      'Each style includes different features and layouts. Click one to see what it offers.</p></div>';

  categories.forEach(function(cat) {
    var currentMode = State.mode || 'forms';
    var styles = DashboardStyles.filter(function(s) {
      return s.category === cat && (!s.modes || s.modes.indexOf(currentMode) >= 0);
    });
    if (styles.length === 0) return;
    html += '<div class="style-category-label">' + cat + '</div><div class="style-grid">';
    styles.forEach(function(s) {
      var selected = State.selectedStyle === s.id;
      var badge = getStyleBadgeHTML(s.id);
      html += '<div class="style-select-card' + (selected ? ' selected' : '') + '" onclick="selectStyle(\'' + escapeJS(s.id) + '\')">' +
          '<div class="style-select-icon"><i class="bi ' + escapeHtml(s.icon) + '"></i></div>' +
          '<div class="style-select-info">' +
              '<div class="style-select-name">' + escapeHtml(s.name) + ' ' + badge + '</div>' +
              '<div class="style-select-desc">' + escapeHtml(s.description) + '</div>' +
              '<div class="style-select-best"><strong>Best for:</strong> ' + escapeHtml(s.bestFor) + '</div>' +
          '</div>' +
          (selected ? '<div class="style-select-check"><i class="bi bi-check-circle-fill"></i></div>' : '') +
      '</div>';
    });
    html += '</div>';

    // Show infographic right after the category containing the selected style
    var selectedInCat = styles.find(function(s) { return s.id === State.selectedStyle; });
    if (selectedInCat) {
      html += renderStyleInfoGraphic(selectedInCat);
    }
  });

  return html;
}

function renderStyleInfoGraphic(s) {
  var featuresHtml = (s.features || []).map(function(f) {
    return '<div class="style-info-feature"><i class="bi bi-check-circle-fill"></i> ' + escapeHtml(f) + '</div>';
  }).join('');

  var warningsHtml = '';
  if (s.warnings && s.warnings.length > 0) {
    warningsHtml = '<div class="style-info-warnings-header"><i class="bi bi-exclamation-triangle-fill"></i> Before You Choose</div>' +
      s.warnings.map(function(w) {
        return '<div class="style-info-warning"><i class="bi bi-exclamation-triangle"></i> ' + escapeHtml(w) + '</div>';
      }).join('');
  }

  var stepsHtml = (s.setupSteps || []).map(function(step, i) {
    return '<div class="style-info-step"><span class="style-info-step-num">' + (i + 1) + '</span> ' + escapeHtml(step) + '</div>';
  }).join('');

  var dbInputHtml = '';
  if (s.requiresSQL) {
    var dbVal = (State.hybridConfig && State.hybridConfig.databaseName) ? escapeHtml(State.hybridConfig.databaseName) : '';
    dbInputHtml = '<div class="style-info-db-input">' +
        '<label style="font-size:0.8rem;font-weight:600;color:#555;display:block;margin-bottom:4px;">' +
            '<i class="bi bi-database"></i> Your Integration Database Name' +
        '</label>' +
        '<input type="text" value="' + dbVal + '" placeholder="e.g. etIntegrations" ' +
            'oninput="State.hybridConfig.databaseName = this.value; saveDraft();" ' +
            'style="padding:6px 10px;border:1px solid #ddd;border-radius:4px;width:100%;max-width:280px;font-size:0.85rem;">' +
        '<small style="color:#888;display:block;margin-top:4px;">The Initial Catalog from your Hybrid Server connection string. ' +
            'Used as <code>USE [database]</code> at the top of schema.sql so tables land in the right place.</small>' +
    '</div>';
  }

  return '<div class="style-infographic" id="style-infographic">' +
      '<div class="style-info-cols">' +
          '<div class="style-info-col">' +
              '<div class="style-info-section-header"><i class="bi bi-check2-square"></i> What You Get</div>' +
              featuresHtml +
              warningsHtml +
          '</div>' +
          '<div class="style-info-col">' +
              '<div class="style-info-section-header"><i class="bi bi-tools"></i> Setup Required</div>' +
              stepsHtml +
              dbInputHtml +
              '<div class="style-info-examples"><strong>Examples:</strong> ' + escapeHtml(s.examples || '') + '</div>' +
          '</div>' +
      '</div>' +
  '</div>';
}
function _buildBaseGenerateStep() {

  var summary = [];
  summary.push('<strong>Dashboard Name:</strong> ' + escapeHtml(State.dashboardTitle || 'Untitled Dashboard'));
  if (State.advancedMode) {
    summary.push('<strong>Source Name:</strong> <code>' + escapeHtml(State.sourceName) + '</code>');
  }
  if (State.mode === 'content' && State.selectedArea) {
    summary.push('<strong>Folder:</strong> ' + escapeHtml(State.selectedArea.name));
    summary.push('<strong>Document Types:</strong> ' + State.selectedDocTypes.length + ' selected');
    summary.push('<strong>Columns:</strong> ' + State.selectedFields.length + ' fields');
  } else if (State.mode === 'forms' && State.selectedTemplate) {
    summary.push('<strong>Form:</strong> ' + escapeHtml(State.selectedTemplate.name));
    summary.push('<strong>Fields:</strong> ' + State.selectedInputIds.length + ' selected');
    summary.push('<strong>Workflow Steps:</strong> ' + State.selectedWorkflowSteps.length + ' tracked');
  } else if (State.mode === 'combined') {
    if (State.selectedArea) {
      summary.push('<strong>Document Folder:</strong> ' + escapeHtml(State.selectedArea.name));
      summary.push('<strong>Document Types:</strong> ' + State.selectedDocTypes.length + ' selected');
      summary.push('<strong>Document Fields:</strong> ' + State.selectedFields.length + ' fields');
    }
    if (State.selectedTemplate) {
      summary.push('<strong>Form:</strong> ' + escapeHtml(State.selectedTemplate.name));
      summary.push('<strong>Form Fields:</strong> ' + State.selectedInputIds.length + ' selected');
    }
    if (State.selectedWorkflowSteps.length > 0) {
      summary.push('<strong>Workflow Steps:</strong> ' + State.selectedWorkflowSteps.length + ' tracked');
    }
  }
  summary.push('<strong>Swimlanes:</strong> ' + State.swimlanes.map(function (s) {
    return escapeHtml(s.name);
  }).join(', '));
  // Security summary
  if (State.securityConfig && State.securityConfig.enabled) {
    summary.push('<strong>Access Control:</strong> <span style="color:#059669;">Enabled (security-first)</span>');
    if (State.securityConfig.powerGroupName) {
      summary.push('<strong>Power Group:</strong> ' + escapeHtml(State.securityConfig.powerGroupName));
    }
    var securedLanes = (State.securityConfig.swimlaneGroups || []).filter(function(g) { return g.groupId; }).length;
    if (securedLanes > 0) {
      summary.push('<strong>Secured Swimlanes:</strong> ' + securedLanes + ' of ' + State.swimlanes.length);
    }
  } else {
    summary.push('<strong>Access Control:</strong> <span style="color:#888;">Disabled (all users see all data)</span>');
  }
  return '<h4>Review your dashboard</h4><div>' + summary.join('</div><div>') + '</div>' +
    (typeof renderPreflightPanel === 'function' ? renderPreflightPanel() : '') +
    '<p>Download the files. In Central, create one custom Get source per query. Use the names exactly as shown.</p><ul>' +
    sourceSpecs().map(function(spec){ return '<li><code>'+escapeHtml(spec.name)+'</code> · '+spec.file+' · '+spec.connection+'</li>'; }).join('') +
    '</ul><p>Grant Get privileges, attach each source to the dashboard under Connect, and leave Run on Load off. Upload index.html, configuration.js and viewmodel.js. See README.html for installation steps.</p>' +
    '<!-- writeback-insert-point -->' +
    '<label><input type="checkbox" '+(State.advancedMode?'checked':'')+' onchange="toggleAdvancedMode(this.checked)"> Edit SQL</label>' +
    renderQueryEditors();
}

function renderGenerateStep() {
  var baseHtml = _buildBaseGenerateStep();
  if (!needsWriteBack()) {
    return baseHtml;
  }
  var style = State.selectedStyle;
  var schemaSQL = generateSchemaSQL();
  var instructions = generateIntegrationInstructions();
  var styleName = {
    'claims': 'Claims System',
    'committee-voting': 'Committee Voting',
    'workflow-actions': 'Workflow Actions',
    'bulk-actions': 'Bulk Actions'
  }[style] || style;
  var warningBanner = "\n        <div class=\"writeback-warning-banner\">\n            <div style=\"display:flex;align-items:flex-start;gap:12px;\">\n                <i class=\"bi bi-exclamation-triangle-fill\" style=\"font-size:1.4rem;color:#856404;flex-shrink:0;margin-top:2px;\"></i>\n                <div>\n                    <strong>On-Prem SQL Server Required</strong>\n                    <p style=\"margin:6px 0 0;font-size:0.9rem;\">\n                        The <strong>".concat(escapeHtml(styleName), "</strong> style requires an on-prem SQL Server connected via Hybrid Server\n                        to track state (votes, claims, decisions, etc.). The generated SQL schema must be deployed\n                        to your SQL Server <strong>before</strong> the dashboard will work.\n                    </p>\n                </div>\n            </div>\n        </div>");
  var schemaSection = "\n        <div class=\"writeback-schema-section\">\n            <div class=\"schema-header\" onclick=\"toggleSchemaSection(this)\">\n                <h4 style=\"margin:0;display:flex;align-items:center;gap:8px;\">\n                    <i class=\"bi bi-database-fill-gear\" style=\"color:var(--primary);\"></i>\n                    Database Schema (Run First)\n                    <span class=\"badge-sql-required\">SQL</span>\n                </h4>\n                <div style=\"display:flex;align-items:center;gap:8px;\">\n                    <button class=\"btn btn-sm\" onclick=\"event.stopPropagation();copySchemaSQL(event)\" title=\"Copy schema SQL\">\n                        <i class=\"bi bi-clipboard\"></i> Copy\n                    </button>\n                    <i class=\"bi bi-chevron-down schema-chevron\"></i>\n                </div>\n            </div>\n            <div class=\"schema-body\" style=\"display:none;\">\n                <p style=\"margin:0 0 12px;font-size:0.85rem;color:#666;\">\n                    <i class=\"bi bi-info-circle\"></i> Run this SQL on your on-prem SQL Server before setting up integrations.\n                    Creates all required tables, indexes, and stored procedures.\n                </p>\n                <div class=\"sql-preview schema-sql-preview\">\n                    <pre id=\"schemaPreview\">".concat(escapeHtml(schemaSQL), "</pre>\n                </div>\n            </div>\n        </div>");
  var instructionRows = instructions.map(function (inst) {
    return "\n        <tr>\n            <td><code>".concat(escapeHtml(inst.name), "</code></td>\n            <td><span class=\"badge ").concat(inst.method === 'ADD' ? 'bg-warning' : 'bg-info', "\" style=\"font-size:0.75rem;\">").concat(inst.method, "</span></td>\n            <td><code style=\"font-size:0.8rem;\">").concat(escapeHtml(inst.sql), "</code></td>\n            <td style=\"font-size:0.85rem;\">").concat(escapeHtml(inst.desc), "</td>\n        </tr>");
  }).join('');
  var instructionsSection = "\n        <div class=\"writeback-schema-section\" style=\"margin-top:15px;\">\n            <div class=\"schema-header\" onclick=\"toggleSchemaSection(this)\">\n                <h4 style=\"margin:0;display:flex;align-items:center;gap:8px;\">\n                    <i class=\"bi bi-plug-fill\" style=\"color:var(--accent);\"></i>\n                    Integration Setup Instructions\n                </h4>\n                <i class=\"bi bi-chevron-down schema-chevron\"></i>\n            </div>\n            <div class=\"schema-body\" style=\"display:none;\">\n                <p style=\"margin:0 0 12px;font-size:0.85rem;color:#666;\">\n                    <i class=\"bi bi-info-circle\"></i> Create these integration sources in\n                    <strong>Etrieve Central -> Admin Settings -> Sources</strong>.\n                    Point each to your Hybrid Server connection. For commands with @ErpId use the server-supplied personal ID code ErpId and omit it from client fields.\n                </p>\n                <div style=\"overflow-x:auto;\">\n                    <table class=\"integration-table\">\n                        <thead>\n                            <tr>\n                                <th>Integration Name</th>\n                                <th>Method</th>\n                                <th>SQL Command</th>\n                                <th>Description</th>\n                            </tr>\n                        </thead>\n                        <tbody>".concat(instructionRows, "</tbody>\n                    </table>\n                </div>\n                <div style=\"margin-top:12px;padding:10px 14px;background:rgba(23,162,184,0.08);border-radius:8px;font-size:0.85rem;\">\n                    <strong>Important:</strong> After creating each source, go to your dashboard form under\n                    <strong>Connect -> Available Sources</strong> and add it. Check <strong>\"Get\"</strong> for\n                    read sources and <strong>\"Add\"</strong> for write sources.\n                </div>\n            </div>\n        </div>");
  var summaryEndMarker = '<!-- writeback-insert-point -->';
  if (baseHtml.indexOf(summaryEndMarker) !== -1) {
    return baseHtml.replace(summaryEndMarker, warningBanner + schemaSection + instructionsSection);
  }
  var stepDescEnd = baseHtml.indexOf('</div>', baseHtml.indexOf('step-description'));
  if (stepDescEnd !== -1) {
    var insertPoint = baseHtml.indexOf('</div>', stepDescEnd + 6);
    if (insertPoint !== -1) {
      var searchFrom = baseHtml.indexOf('clipboard-check');
      if (searchFrom !== -1) {
        var depth = 0;
        var idx = baseHtml.indexOf('<div', searchFrom - 50);
        for (var i = idx; i < baseHtml.length; i++) {
          if (baseHtml.substring(i, i + 4) === '<div') depth++;
          if (baseHtml.substring(i, i + 6) === '</div>') {
            depth--;
            if (depth === 0) {
              return baseHtml.substring(0, i + 6) + warningBanner + schemaSection + instructionsSection + baseHtml.substring(i + 6);
            }
          }
        }
      }
    }
  }
  return warningBanner + baseHtml + schemaSection + instructionsSection;
}
function toggleSchemaSection(header) {
  var body = header.nextElementSibling;
  var chevron = header.querySelector('.schema-chevron');
  if (body.style.display === 'none') {
    body.style.display = 'block';
    chevron.classList.add('rotated');
  } else {
    body.style.display = 'none';
    chevron.classList.remove('rotated');
  }
}
function copySchemaSQL(e) {
  try {
    var schemaSQL = generateSchemaSQL();
  } catch (err) {
    showToast('Failed to generate schema SQL.', 'error');
    return;
  }
  navigator.clipboard.writeText(schemaSQL).then(function () {
    var btn = e.target.closest('button');
    if (btn) {
      var orig = btn.innerHTML;
      btn.innerHTML = '<i class="bi bi-check"></i> Copied!';
      setTimeout(function () {
        btn.innerHTML = orig;
      }, 2000);
    }
  })["catch"](function () {
    showToast('Failed to copy - try selecting and copying manually.', 'error');
  });
}
// ---- Reference-file wrappers ------------------------------------------------
// The setup guide and SQL are copy-paste reference files. Etrieve form upload only
// accepts web files (.html/.js/.css), so we emit them as .html instead of .md/.sql.
// That lets users upload them to the form and keep the guide + SQL saved in the cloud.
function _rfEsc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
function _rfInline(s) {
  // inline code first so ** inside a code span is not treated as bold
  s = s.replace(/`([^`]+)`/g, function (_m, c) { return '<code>' + c + '</code>'; });
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  return s;
}
// Lightweight Markdown -> HTML for the constructs generateReadme() uses:
// headings, bold, inline code, tables, bullet/numbered lists, blockquotes, hr, paragraphs.
function mdToHtml(md) {
  var lines = String(md).split('\n');
  var out = [];
  var i = 0;
  while (i < lines.length) {
    var raw = lines[i];
    var line = raw.replace(/\s+$/, '');
    if (line.trim() === '') { i++; continue; }
    if (/^---+$/.test(line.trim())) { out.push('<hr>'); i++; continue; }
    var h = /^(#{1,6})\s+(.*)$/.exec(line);
    if (h) { var lvl = h[1].length; out.push('<h' + lvl + '>' + _rfInline(_rfEsc(h[2])) + '</h' + lvl + '>'); i++; continue; }
    if (line.charAt(0) === '|' && i + 1 < lines.length && /^\|?[\s:|-]+\|?$/.test(lines[i + 1].trim()) && lines[i + 1].indexOf('-') >= 0) {
      var parseRow = function (r) { return r.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(function (c) { return c.trim(); }); };
      var header = parseRow(line);
      i += 2;
      var body = [];
      while (i < lines.length && lines[i].trim().charAt(0) === '|') { body.push(parseRow(lines[i])); i++; }
      var t = '<table><thead><tr>';
      for (var hc = 0; hc < header.length; hc++) { t += '<th>' + _rfInline(_rfEsc(header[hc])) + '</th>'; }
      t += '</tr></thead><tbody>';
      for (var br = 0; br < body.length; br++) {
        t += '<tr>';
        for (var bc = 0; bc < body[br].length; bc++) { t += '<td>' + _rfInline(_rfEsc(body[br][bc])) + '</td>'; }
        t += '</tr>';
      }
      out.push(t + '</tbody></table>');
      continue;
    }
    if (/^>\s?/.test(line)) {
      var q = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) { q.push(lines[i].replace(/^>\s?/, '')); i++; }
      out.push('<blockquote>' + _rfInline(_rfEsc(q.join(' '))) + '</blockquote>');
      continue;
    }
    if (/^\s*[-*]\s+/.test(raw)) {
      var ul = [];
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) { ul.push(lines[i].replace(/^\s*[-*]\s+/, '')); i++; }
      out.push('<ul>' + ul.map(function (it) { return '<li>' + _rfInline(_rfEsc(it)) + '</li>'; }).join('') + '</ul>');
      continue;
    }
    if (/^\s*\d+\.\s+/.test(raw)) {
      var ol = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) { ol.push(lines[i].replace(/^\s*\d+\.\s+/, '')); i++; }
      out.push('<ol>' + ol.map(function (it) { return '<li>' + _rfInline(_rfEsc(it)) + '</li>'; }).join('') + '</ol>');
      continue;
    }
    var para = [];
    while (i < lines.length) {
      var l = lines[i];
      if (l.trim() === '' || /^---+$/.test(l.trim()) || /^#{1,6}\s/.test(l) || l.trim().charAt(0) === '|' || /^>\s?/.test(l) || /^\s*[-*]\s+/.test(l) || /^\s*\d+\.\s+/.test(l)) break;
      para.push(l); i++;
    }
    out.push('<p>' + _rfInline(_rfEsc(para.join(' '))) + '</p>');
  }
  return out.join('\n');
}
function wrapReadmeHtml(md, title) {
  var css = 'body{font-family:"Segoe UI",system-ui,sans-serif;line-height:1.6;color:#222;max-width:900px;margin:0 auto;padding:32px 24px;}'
    + 'h1,h2,h3,h4{color:#00573c;margin-top:1.4em;line-height:1.25;}h1{border-bottom:3px solid #00573c;padding-bottom:8px;}'
    + 'code{background:#f0f2f5;padding:2px 6px;border-radius:4px;font-family:Consolas,monospace;font-size:0.9em;}'
    + 'table{border-collapse:collapse;width:100%;margin:14px 0;font-size:0.92rem;}th,td{border:1px solid #dee2e6;padding:8px 12px;text-align:left;vertical-align:top;}th{background:#00573c;color:#fff;}'
    + 'blockquote{border-left:4px solid #F2A900;background:#fffbea;margin:14px 0;padding:10px 16px;color:#664d03;}'
    + 'hr{border:none;border-top:1px solid #e0e0e0;margin:26px 0;}ul,ol{padding-left:24px;}li{margin:3px 0;}'
    + '.rf-note{background:#e8f4fd;border:1px solid #b6d4fe;border-radius:8px;padding:12px 16px;margin-bottom:20px;font-size:0.92rem;}';
  return '<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="UTF-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>'
    + _rfEsc(title || 'Dashboard') + ' - Setup Guide</title>\n<style>' + css + '</style>\n</head>\n<body>\n'
    + '<div class="rf-note"><strong>About this file:</strong> this is your dashboard setup guide, saved as HTML so you can upload it to the Etrieve form and keep it with the dashboard. The query files listed below work the same way: open one, copy the SQL from the code box, and paste it into the Etrieve source.</div>\n'
    + mdToHtml(md) + '\n</body>\n</html>';
}
function wrapSqlHtml(sql, title, subtitle) {
  var css = 'body{font-family:"Segoe UI",system-ui,sans-serif;margin:0;padding:24px;background:#f5f7fa;color:#222;}'
    + '.wrap{max-width:1000px;margin:0 auto;}h1{color:#00573c;font-size:1.3rem;margin:0 0 6px;}p{color:#555;margin:0 0 16px;}'
    + 'pre{background:#1e1e1e;color:#d4d4d4;padding:20px;border-radius:8px;overflow:auto;font-family:Consolas,monospace;font-size:0.85rem;line-height:1.5;white-space:pre;}';
  return '<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="UTF-8">\n<meta name="viewport" content="width=device-width, initial-scale=1">\n<title>'
    + _rfEsc(title || 'SQL') + '</title>\n<style>' + css + '</style>\n</head>\n<body>\n<div class="wrap">\n<h1>' + _rfEsc(title || 'SQL') + '</h1>\n<p>'
    + 'Dashboard Builder v' + _rfEsc(WIZARD_VERSION) + ' · ' + _rfEsc(subtitle || '') + ' Click inside the box, select all (Ctrl+A), copy (Ctrl+C), then paste where instructed.</p>\n<pre>' + _rfEsc(sql) + '</pre>\n</div>\n</body>\n</html>';
}

function validateBuildSelection() {
  function check(selection, data, label) {
    var available = new Set((data || []).map(function (item) { return String(item.id); }));
    var missing = (selection || []).filter(function (id) { return !available.has(String(id)); });
    if (missing.length) throw Error('Check the selected ' + label + ' before downloading. Missing IDs: ' + missing.join(', '));
  }
  if (State.mode !== 'forms') {
    var area = State.selectedArea.id;
    if (!State.selectedDocTypes.length) throw Error('Select a document type before downloading.');
    check(State.selectedDocTypes, SimulatedData.documentTypes[area], 'document types');
    check(State.selectedFields, SimulatedData.keyFields[area], 'document fields');
  }
  if (State.mode !== 'content') {
    var realInputs = State.selectedInputIds.filter(function (id) {
      return id !== '__currentStepName__' && id !== '__assignedTo__';
    });
    check(realInputs, SimulatedData.formInputIds[State.selectedTemplate.id], 'form inputs');
  }
}

function generateDashboardFiles() {
  if (!State.swimlanes.length || new Set(State.swimlanes.map(function(lane){return lane.name;})).size!==State.swimlanes.length)
      throw Error('Choose distinct swimlane names before downloading.');
  if (!String(State.sourceName||'').trim()) throw Error('Specify a source name before downloading.');
  if (window.builderLoading || (State.mode !== 'content' && !State.selectedTemplate) ||
      (State.mode !== 'forms' && !State.selectedArea)) throw Error('Wait for source metadata or select the source again.');
  if (pendingQueryReview()) throw Error('Review the previous SQL and resolve empty or changed queries before downloading.');

  validateBuildSelection();
  var config = generateConfigJS();
  var viewModel = generateViewModelJS();
  var indexHtml = generateIndexHTML();
  var readme = generateReadme();
  // Rename the .md/.sql filenames the guide mentions to the .html names we actually emit,
  // so the instructions match the files (they are all uploadable to the form now).
  readme = readme
    .replace(/integration-query\.sql/g, 'integration-query.html')
    .replace(/content-query\.sql/g, 'content-query.html')
    .replace(/forms-query\.sql/g, 'forms-query.html')
    .replace(/schema\.sql/g, 'schema.html')
    .replace(/README\.md/g, 'README.html');
  var files = {
    'configuration.js': config,
    'viewmodel.js': viewModel,
    'index.html': indexHtml,
    'README.html': wrapReadmeHtml(readme, State.dashboardTitle || State.sourceName || 'Dashboard')
  };
  sourceSpecs().forEach(function(spec){
    files[spec.file] = wrapSqlHtml(sourceQuery(spec), spec.name, 'Create the Get source on ' + spec.connection + '.');
  });
  if (needsWriteBack()) {
    var schemaSQL = generateSchemaSQL();
    if (schemaSQL) {
      files['schema.html'] = wrapSqlHtml(schemaSQL, 'Write-Back Schema SQL', 'Run this on your on-prem SQL Server (SSMS): copy the SQL below.');
    }
  }
  return files;
}
function getStyleBadgeHTML(styleId) {
  var styleDef = DashboardStyles.find(function(s) { return s.id === styleId; });
  if (styleDef && styleDef.requiresSQL) {
    return '<span class="badge-hybrid-required" title="Requires on-prem SQL Server + Hybrid Server"><i class="bi bi-hdd-network"></i> Hybrid Server</span>';
  }
  return '<span class="badge-cloud-only" title="Cloud-only, no on-prem server needed"><i class="bi bi-cloud-check"></i> Cloud Only</span>';
}
console.log('Dashboard Builder Wizard v' + (typeof WIZARD_VERSION !== 'undefined' ? WIZARD_VERSION : '?') + ' - Style generators + write-back SQL loaded');
if (typeof define === 'function' && define.amd) {
  define('template/wizard-generators', ['template/wizard-demo'], function () {
    return {
      loaded: true
    };
  });
}
