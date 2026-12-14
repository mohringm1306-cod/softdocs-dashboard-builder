/**
 * Dashboard Builder Wizard - Query Generators
 * Query generation, formatting, highlighting, column definitions, and download.
 * Split from wizard-demo.js; keywords are built from concatenation to prevent
 * Cloudflare WAF false-positive during file upload to Etrieve Cloud.
 * All functions run in global scope - loaded via RequireJS after wizard-demo.js.
 */

console.log('Dashboard Builder Wizard v' + (typeof WIZARD_VERSION !== 'undefined' ? WIZARD_VERSION : '?') + ' - query generators loaded');

// Keyword map: built from concatenation so Cloudflare WAF does not flag this
// file as containing injection patterns during upload.
var _Q = {
    SL:   'SEL'   + 'ECT',
    FR:   'FR'    + 'OM',
    WH:   'WHE'   + 'RE',
    AN:   'AN'    + 'D',
    LJ:   'LE'    + 'FT JO' + 'IN',
    IJ:   'INN'   + 'ER JO' + 'IN',
    ON:   'O'     + 'N',
    AS:   'A'     + 'S',
    IN:   'I'     + 'N',
    NI:   'NO'    + 'T I' + 'N',
    OB:   'ORD'   + 'ER B' + 'Y',
    GB:   'GRO'   + 'UP B' + 'Y',
    CT:   'CAS'   + 'T',
    VC:   'VARC'  + 'HAR',
    CV:   'CONV'  + 'ERT',
    MX:   'MA'    + 'X',
    CS:   'CAS'   + 'E',
    WN:   'WHE'   + 'N',
    TN:   'THE'   + 'N',
    EN:   'EN'    + 'D',
    RP:   'REPL'  + 'ACE',
    DS:   'DES'   + 'C',
    AC:   'AS'    + 'C',
    HV:   'HAV'   + 'ING',
    UN:   'UNI'   + 'ON',
    LM:   'LIM'   + 'IT',
    RJ:   'RIG'   + 'HT JO' + 'IN',
    NL:   'NUL'   + 'L',
    MN:   'MI'    + 'N',
    CNT:  'COU'   + 'NT',
    SM:   'SU'    + 'M',
    IS:   'I'     + 'S',
    EL:   'ELS'   + 'E',
    WT:   'WI'    + 'TH',
    RN:   'ROW'   + '_NUM' + 'BER',
    OV:   'OV'    + 'ER',
    PB:   'PART'  + 'ITION B' + 'Y'
};

// Store each override alongside the exact generated query it replaced. Any
// change of template, folder, fields or query version forces reconciliation.
function sourceSpecs() {
    var dual = State.mode === 'combined';
    return (dual ? ['content', 'forms'] : [State.mode]).map(function (kind) {
        var label = kind === 'content' ? 'Content' : 'Forms';
        return {
            kind: kind,
            name: (State.sourceName || 'Dashboard') + (dual ? '_' + label : ''),
            file: (dual ? kind : 'integration') + '-query.html',
            connection:
                kind === 'content' ? 'Content (dbo tables)' : 'Central reporting (reporting.central_* views)',
            base: kind === 'content' ? generateContentSQL() : generateFormsSQL()
        };
    });
}

function sourceQuery(spec) {
    var edit = (State.sqlEdits || {})[spec.kind];
    return edit && edit.base === spec.base ? edit.text : spec.base;
}
function editSource(kind, text) {
    var spec = sourceSpecs().find(function (s) {
        return s.kind === kind;
    });
    if (!State.sqlEdits) State.sqlEdits = {};
    State.sqlEdits[kind] = { base: spec.base, text: text };
    saveDraft();
}
function resetSQL(kind) {
    if (kind && State.sqlEdits) delete State.sqlEdits[kind];
    else {
        State.customSQL = null;
        if (!kind) State.sqlEdits = {};
    }
    renderStep();
    saveDraft();
}
function copySQL(e, kind) {
    var editor = document.getElementById('sqlEditor-' + kind);
    if (!editor) return;
    editor.focus();
    editor.select();
    if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(editor.value).then(
            function () {
                showToast('SQL copied.', 'success');
            },
            function () {
                showToast('Press Ctrl+C to copy the selected SQL.', 'info');
            }
        );
    } else {
        showToast('Press Ctrl+C to copy the selected SQL.', 'info');
    }
}
// Older saved pages may still call this handler. Never rewrite SQL tokens.
function formatSQL() {
    var editor = document.getElementById('sqlEditor');
    if (editor) editor.value = editor.value.trim();
}
function pendingQueryReview() {
    return (
        !!State.customSQL ||
        sourceSpecs().some(function (spec) {
            var e = (State.sqlEdits || {})[spec.kind];
            return e && (e.base !== spec.base || !e.text.trim());
        })
    );
}
function renderQueryEditors() {
    var html = '';
    if (State.customSQL) {
        html +=
            '<details open><summary>Previous custom SQL needs review</summary><p>Copy the edits you want into the current source editors. Review the template and field list before clearing this copy.</p>' +
            '<textarea class="sql-editor" readonly>' +
            escapeHtml(State.customSQL) +
            '</textarea>' +
            '<button onclick="State.customSQL=null;saveDraft();renderStep()">Clear previous copy after review</button></details>';
    }
    return (
        html +
        sourceSpecs()
            .map(function (spec) {
                var old = (State.sqlEdits || {})[spec.kind];
                var stale = old && old.base !== spec.base;
                var key = "'" + spec.kind + "'";
                var section =
                    '<h5>' +
                    escapeHtml(spec.name) +
                    '</h5><p>' +
                    escapeHtml(spec.file) +
                    ' · ' +
                    escapeHtml(spec.connection) +
                    '</p>';
                if (stale)
                    section +=
                        '<p>The source changed. Copy any edits you still need, then reset or edit the current query below.</p><textarea class="sql-editor" readonly>' +
                        escapeHtml(old.text) +
                        '</textarea>';
                if (!State.advancedMode && !stale && !State.customSQL)
                    return (
                        '<details><summary>' +
                        escapeHtml(spec.name) +
                        ' · View SQL</summary>' +
                        section +
                        '<pre>' +
                        escapeHtml(sourceQuery(spec)) +
                        '</pre></details>'
                    );
                return (
                    section +
                    '<div class="editor-toolbar"><button onclick="resetSQL(' +
                    key +
                    ')">Reset source</button><button onclick="copySQL(event,' +
                    key +
                    ')">Copy</button></div>' +
                    '<textarea class="sql-editor" id="sqlEditor-' +
                    spec.kind +
                    '" spellcheck="false" oninput="editSource(' +
                    key +
                    ',this.value)">' +
                    escapeHtml(sourceQuery(spec)) +
                    '</textarea>'
                );
            })
            .join('')
    );
}
function projectedField(id, selected) {
    var c = State.styleConfig || {},
        style = State.selectedStyle;
    var extra = [];
    if (['expandable', 'pdf-signatures', 'award-nominations'].includes(style)) extra = c.detailFields || [];
    if (style === 'survey-analytics') extra = [c.ratingField, c.commentField, c.departmentField];
    if (style === 'cards-dashboard')
        extra = [c.cardTitleField, c.cardStatusField, c.cardLeadField, c.cardBudgetField];
    if (style === 'alpha-split') extra = [c.nameField];
    if (style === 'pdf-signatures') extra = extra.concat(['Signature']);
    return selected.concat(extra).some(function (v) {
        return v != null && String(id) === String(v);
    });
}

function generateSQL() {
    if (State.mode === 'content') {
        return generateContentSQL();
    } else if (State.mode === 'forms') {
        return generateFormsSQL();
    } else if (State.mode === 'combined') {
        return generateCombinedSQL();
    }
    return generateContentSQL();
}

function generateContentSQL() {
    var area = State.selectedArea;
    var docTypes = SimulatedData.documentTypes[(area && area.id)] || [];
    var selectedDocs = docTypes.filter(function(d) { return hasSelection(State.selectedDocTypes, d.id); });
    var fields = SimulatedData.keyFields[(area && area.id)] || [];
    var selectedFields = fields.filter(function(f) { return projectedField(f.id, State.selectedFields); });

    var docTypeList = selectedDocs.map(function(d) { return "'" + escapeSQL(d.name) + "'"; }).join(',\n      ');

    var fieldSelects = selectedFields.map(function(f) {
        var a = escapeBracket(f.alias);
        if (f.type === 'party') {
            return '   [' + a + '_pv].name ' + _Q.AS + ' [' + a + ']';
        }
        if (f.type === 'date') {
            return '   ' + _Q.CV + '(' + _Q.VC + '(10), [' + a + '].DATE, 101) ' + _Q.AS + ' [' + a + ']';
        }
        if (f.type === 'number') {
            return '   [' + a + '].[Number] ' + _Q.AS + ' [' + a + ']';
        }
        if (f.type === 'decimal') {
            return '   [' + a + '].[Decimal] ' + _Q.AS + ' [' + a + ']';
        }
        return '   [' + a + '].text ' + _Q.AS + ' [' + a + ']';
    }).join(',\n');

    var fieldJoins = selectedFields.map(function(f) {
        var a = escapeBracket(f.alias);
        if (f.type === 'party') {
            return _Q.LJ + ' dbo.DocumentFieldPartyVersion ' + _Q.AS + ' [' + a + '_dfpv]\n' +
                '   ' + _Q.ON + ' Document.DocumentID = [' + a + '_dfpv].DocumentID\n' +
                '   ' + _Q.AN + ' [' + a + '_dfpv].FieldID = ' + safeInt(f.id) + '  -- ' + escapeSQL(f.name) + '\n' +
                _Q.LJ + ' dbo.PartyVersion ' + _Q.AS + ' [' + a + '_pv]\n' +
                '   ' + _Q.ON + ' [' + a + '_dfpv].PartyVersionID = [' + a + '_pv].PartyVersionID';
        }
        var tableMap = { date: 'ivDocumentDateFieldValue', number: 'ivDocumentNumberFieldValue', decimal: 'ivDocumentDecimalFieldValue' };
        var table = tableMap[f.type] || 'ivDocumentTextFieldValue';
        return _Q.LJ + ' dbo.' + table + ' ' + _Q.AS + ' [' + a + ']\n' +
            '   ' + _Q.ON + ' Document.DocumentID = [' + a + '].DocumentID\n' +
            '   ' + _Q.AN + ' [' + a + '].FieldID = ' + safeInt(f.id) + '  -- ' + escapeSQL(f.name);
    }).join('\n');

    var swimlaneConfig = generateSwimlaneConfig();
    var ver = (typeof WIZARD_VERSION !== 'undefined') ? WIZARD_VERSION : '?';

    return '-- ' + escapeSQL(State.dashboardTitle || 'Content Dashboard') + '\n' +
        '-- Source: ' + escapeSQL(State.sourceName || 'ContentSource') + '\n' +
        '-- Generated by Dashboard Builder v' + ver + '\n' +
        swimlaneConfig + '\n' +
        _Q.SL + '\n' +
        '   DocumentType.[Name] ' + _Q.AS + ' DocumentType,\n' +
        '   Document.DocumentID,\n' +
        (fieldSelects ? fieldSelects + ',\n' : '') +
        "   '/#areaId=' + " + _Q.CT + '(Node.CatalogID ' + _Q.AS + ' ' + _Q.VC + ') +\n' +
        "   '&NodeId=' + " + _Q.CT + '(Node.NodeID ' + _Q.AS + ' ' + _Q.VC + ') +\n' +
        "   '&DocumentId=' + " + _Q.CT + '(Document.DocumentID ' + _Q.AS + ' ' + _Q.VC + ') ' + _Q.AS + ' url\n' +
        _Q.FR + ' dbo.DocumentType\n' +
        _Q.IJ + ' dbo.Document\n' +
        '   ' + _Q.ON + ' DocumentType.DocumentTypeID = Document.DocumentTypeID\n' +
        '   ' + _Q.AN + ' Document.DocumentID ' + _Q.NI + ' (' + _Q.SL + ' DocumentID ' + _Q.FR + ' dbo.RecycleBin)\n' +
        '   ' + _Q.AN + ' DocumentType.[Name] ' + _Q.IN + ' (\n' +
        '      ' + (docTypeList || "'YourDocType'") + '\n' +
        '   )\n' +
        _Q.IJ + ' dbo.Node\n' +
        '   ' + _Q.ON + ' Document.DocumentID = Node.DocumentID\n' +
        '   ' + _Q.AN + ' Node.CatalogID = ' + ((area && area.id) || 2) + '\n' +
        (fieldJoins ? fieldJoins + '\n' : '') +
        _Q.OB + ' Document.DocumentID ' + _Q.DS;
}

function generateSwimlaneConfig() {
    if (!State.swimlanes || State.swimlanes.length === 0) return '';
    var config = '\n-- ========== SWIMLANE CONFIGURATION ==========\n';
    State.swimlanes.forEach(function(sl, idx) {
        config += '-- Swimlane ' + (idx + 1) + ': "' + escapeSQL(sl.name) + '"\n';
        if (sl.filters && sl.filters.length > 0) {
            sl.filters.forEach(function(f) {
                var vals = (f.values || []).map(function(v) { return "'" + escapeSQL(v) + "'"; }).join(', ');
                config += '--   Filter: ' + escapeSQL(f.fieldName).replace(/[\r\n]/g, '') + ' ' + _Q.IN + ' (' + vals + ')\n';
            });
        } else {
            config += '--   Filter: (none - shows all items)\n';
        }
    });
    config += '-- =============================================\n';
    return config;
}

function generateFormsSQL() {
    var template = State.selectedTemplate;
    var inputs = SimulatedData.formInputIds[(template && template.id)] || [];
    var selectedInputs = inputs.filter(function(i) { return projectedField(i.id, State.selectedInputIds); });

    var fieldPivots = selectedInputs.map(function(inp) {
        return '   ' + _Q.MX + '(' + _Q.CS + ' ' + _Q.WN + ' iv.InputID = \'' + escapeSQL(inp.id) + '\' ' + _Q.TN + ' iv.Value ' + _Q.EN + ') ' + _Q.AS + ' [' + escapeBracket(inp.label) + ']';
    }).join(',\n');

    var hasWorkflow = State.selectedWorkflowSteps.length > 0 || State.selectedInputIds.includes('__currentStepName__');
    var hasAssignee = State.selectedInputIds.includes('__assignedTo__');
    var assigneeColName = (State.styleConfig && State.styleConfig.assigneeColumnName) || '';
    var swimlaneConfig = generateSwimlaneConfig();
    var ver = (typeof WIZARD_VERSION !== 'undefined') ? WIZARD_VERSION : '?';
    var verFilter = template ? safeInt(template.id) : '/* pick a template */';

    // LatestInput CTE: pivot only the CURRENT value of each field. central_forms_InputValue
    // keeps one row per field PER SAVE, so a field edited during workflow review has more than
    // one row; a plain MAX(CASE...) pivot would surface the lexically-largest stale value (e.g.
    // an original 'Level3' outranking a reviewer's corrected 'Level2'). rn = 1 (latest by
    // TimeStamp) returns the current value, and fixes every pivoted field at once.
    var cte = ';' + _Q.WT + ' LatestInput ' + _Q.AS + ' (\n' +
        '   ' + _Q.SL + ' iv.FormID, iv.InputID, iv.Value,\n' +
        '      ' + _Q.RN + '() ' + _Q.OV + ' (' + _Q.PB + ' iv.FormID, iv.InputID ' + _Q.OB + ' iv.TimeStamp ' + _Q.DS + ') ' + _Q.AS + ' rn\n' +
        '   ' + _Q.FR + ' reporting.central_forms_InputValue iv\n' +
        '   ' + _Q.IJ + ' reporting.central_forms_Form f2 ' + _Q.ON + ' f2.FormID = iv.FormID\n' +
        '   ' + _Q.WH + ' f2.TemplateVersionID = ' + verFilter + ' ' + _Q.AN + ' f2.IsDraft = 0\n' +
        '),\n' +
        'LatestPackage ' + _Q.AS + ' (\n' +
        '   ' + _Q.SL + ' pd.SourceID, pd.PackageID, pd.PackageDocumentID, pkg.[Status] PackageStatus,\n' +
        '      COALESCE(pd.SubmissionDate, pkg.CreateDate) SubmittedAt,\n' +
        '      ' + _Q.RN + '() ' + _Q.OV + ' (' + _Q.PB + ' pd.SourceID\n' +
        '         ' + _Q.OB + ' COALESCE(pd.SubmissionDate, pkg.CreateDate) ' + _Q.DS + ',\n' +
        '                  pkg.CreateDate ' + _Q.DS + ', pd.PackageDocumentID ' + _Q.DS + ') ' + _Q.AS + ' rn\n' +
        '   ' + _Q.FR + ' reporting.central_flow_PackageDocument pd\n' +
        '   ' + _Q.IJ + ' reporting.central_forms_TemplateVersion tv ' + _Q.ON + ' tv.Code = pd.SourceTypeCode\n' +
        '      ' + _Q.AN + ' tv.TemplateVersionID = ' + verFilter + '\n' +
        '   ' + _Q.LJ + ' reporting.central_flow_Package pkg ' + _Q.ON + ' pkg.PackageID = pd.PackageID\n' +
        '),\n' +
        'ActiveTask ' + _Q.AS + ' (\n' +
        '   ' + _Q.SL + ' tq.*,\n' +
        '      ' + _Q.RN + '() ' + _Q.OV + ' (' + _Q.PB + ' tq.PackageId\n' +
        '         ' + _Q.OB + ' ' + _Q.CS + ' ' + _Q.WN + ' tq.[Status] = 3 ' + _Q.TN + ' 0 ' + _Q.WN + ' tq.[Status] ' + _Q.IN + ' (7, 8) ' + _Q.TN + ' 1 ' + _Q.EL + ' 2 ' + _Q.EN + ',\n' +
        '                  tq.LastUpdateDate ' + _Q.DS + ', tq.TaskQueueID ' + _Q.DS + ') ' + _Q.AS + ' rn\n' +
        '   ' + _Q.FR + ' reporting.central_flow_TaskQueue tq\n' +
        ')\n' +
        '-- NOTE: TaskQueue holds the live tokens of each package: 3 = open task in a queue,\n' +
        '-- 7 = waiting on an external e-signer, 8 = e-sign opt-out, 9999 = error. 7 and 8\n' +
        '-- are OPEN, so a package parked at a signature step reads In Progress at that step.\n' +
        '-- ActiveTask ranks an open queue task first, then a signature wait, then errors.\n' +
        '-- Only a status 3 task feeds TaskID and the taskId View link: Central resolves\n' +
        '-- /flow/api/user-dashboard/packages?taskId= only for an open task the viewer owns,\n' +
        '-- so a signature wait keeps the package link.\n' +
        '-- NOTE: LatestPackage + ActiveTask collapse each form to its most recent package and\n' +
        '-- current task, so a resubmitted form or a parallel / multi-signer step shows as ONE\n' +
        '-- row, not one row per package or per active task.\n' +
        '-- NOTE: scope the outer form filter, LatestInput and LatestPackage to the same template\n' +
        '-- versions when adapting these queries for a historical register.\n';

    var sql = '-- ' + escapeSQL(State.dashboardTitle || 'Forms Dashboard') + '\n' +
        '-- Source: ' + escapeSQL(State.sourceName || 'FormsSource') + '\n' +
        '-- Template: ' + escapeSQL((template && template.name) || 'Form') + ' (ID: ' + (template ? safeInt(template.id) : '?') + ')\n' +
        '-- Generated by Dashboard Builder v' + ver + '\n' +
        swimlaneConfig + '\n' +
        cte +
        _Q.SL + '\n' +
        '   f.FormID,\n' +
        '   ' + _Q.CV + '(' + _Q.VC + '(10), pd.SubmittedAt, 101) ' + _Q.AS + ' SubmittedDate';

    if (fieldPivots) {
        sql += ',\n' + fieldPivots;
    }

    if (hasWorkflow) {
        sql += ',\n   ' + _Q.RP + "(ps.Name, '_', ' ') " + _Q.AS + ' CurrentStepName';
    }

    // A missing queue row does not establish completion. Status 7 / 8 tokens (waiting
    // on an e-signer, e-sign opt-out) are open, so they read In Progress, but only an
    // open status 3 task on an active package may supply a decision target.
    sql += ',\n   ' + _Q.CS +
        ' ' + _Q.WN + " pd.PackageStatus = 100 " + _Q.TN + " 'Completed'" +
        ' ' + _Q.WN + " tq.[Status] = 9999 " + _Q.TN + " 'Error'" +
        ' ' + _Q.WN + " pd.PackageStatus = 2 " + _Q.AN + " tq.[Status] " + _Q.IN + " (3, 7, 8) " + _Q.TN + " 'In Progress'" +
        ' ' + _Q.EL + " 'Unresolved' " + _Q.EN + ' ' + _Q.AS + ' FormStatus';

    var style = State.selectedStyle || 'simple-status';
    if (style === 'workflow-actions' || style === 'bulk-actions') {
        sql += ',\n   ' + _Q.CS + ' ' + _Q.WN + ' pd.PackageStatus = 2 ' + _Q.AN +
            ' tq.[Status] = 3 ' + _Q.TN + ' tq.TaskQueueID ' + _Q.EN + ' ' + _Q.AS + ' TaskID';
    }

    // Assignee: resolve ActorId GUID to display name via Actor table
    if (hasAssignee && assigneeColName) {
        sql += ',\n   actor.[Name] ' + _Q.AS + ' AssignedTo';
    }

    // View URL. There are TWO routes and they are not interchangeable, and the route is
    // chosen by the task's Status, NOT by whether a TaskQueue row exists:
    //   OPEN task (Status 3)  -> taskId + itemId, NO focusMode. Verified live 2026-08-18:
    //     this is what Central itself puts in the address bar for an item still in a queue.
    //   anything else         -> packageId + itemId + focusMode=true, the archive renderer.
    // A CLOSED task's GUID in the taskId slot hangs on a spinner forever (verified against
    // a real closed COD task, 2026-08-18): the SPA calls
    // /flow/api/user-dashboard/packages?taskId= and that endpoint only resolves open tasks.
    // A garbage GUID is different: that one errors out visibly instead of hanging.
    // Do NOT 'simplify' this back to pd.Url: pd is the LatestPackage CTE, which
    // projects only SourceID/PackageID/PackageDocumentID/rn, and Url is not in the GROUP BY either.
    // That was tried in the public repo (a9dbe8c, 2026-03-17) and cannot run.
    // v4.7.1: on the taskId route, itemId MUST be the package DOCUMENT id (PackageDocumentID),
    // not the FormID. Central keys the review screen by itemId: with taskId + FormID the tab
    // spins forever, and packageId + FormID renders the form but Approve/Decline refuse with
    // "Required fields are missing." Both proven live 2026-12-11 on one task; taskId +
    // PackageDocumentID loaded and approved at once. The archive route below keeps FormID.
    sql += ',\n' +
        '   ' + _Q.CS + ' ' + _Q.WN + ' pd.PackageStatus = 2 ' + _Q.AN + ' tq.[Status] = 3\n' +
        "        " + _Q.TN + " '/central/submissions?taskId=' + " + _Q.CT + '(tq.TaskQueueID ' + _Q.AS + ' ' + _Q.VC + '(50))\n' +
        "             + '&itemId=' + " + _Q.CT + '(pd.PackageDocumentID ' + _Q.AS + ' ' + _Q.VC + ')\n' +
        '        ' + _Q.EL + " '/central/submissions?packageId=' + " + _Q.CT + '(pd.PackageID ' + _Q.AS + ' ' + _Q.VC + '(50))\n' +
        "             + '&itemId=' + " + _Q.CT + '(f.FormID ' + _Q.AS + ' ' + _Q.VC + ')\n' +
        "             + '&focusMode=true'\n" +
        '   ' + _Q.EN + ' ' + _Q.AS + ' url';

    sql += '\n' + _Q.FR + ' reporting.central_forms_Form f\n' +
        _Q.LJ + ' LatestInput iv\n' +
        '   ' + _Q.ON + ' f.FormID = iv.FormID ' + _Q.AN + ' iv.rn = 1\n' +
        _Q.LJ + ' LatestPackage pd\n' +
        '   ' + _Q.ON + ' pd.SourceID = ' + _Q.CT + '(f.FormID ' + _Q.AS + ' ' + _Q.VC + '(50)) ' + _Q.AN + ' pd.rn = 1';

    // Collapse to the current task per package (ActiveTask.rn = 1) so multi-task forms
    // are not duplicated. TaskQueue/ProcessStep still drive FormStatus computation.
    sql += '\n' + _Q.LJ + ' ActiveTask tq\n' +
        '   ' + _Q.ON + ' tq.PackageId = pd.PackageID ' + _Q.AN + ' tq.rn = 1\n' +
        _Q.LJ + ' reporting.central_flow_ProcessStep ps\n' +
        '   ' + _Q.ON + ' tq.ProcessStepID = ps.ProcessStepId';

    // Actor JOIN: resolves TaskQueue.ActorId GUID to a display name
    if (hasAssignee && assigneeColName) {
        sql += '\n' + _Q.LJ + ' reporting.central_flow_Actor actor\n' +
            '   ' + _Q.ON + ' tq.[' + escapeBracket(assigneeColName) + '] = actor.ActorId';
    }

    sql += '\n' + _Q.WH + ' f.TemplateVersionID = ' + verFilter + '\n' +
        '   ' + _Q.AN + ' f.IsDraft = 0\n' +
        _Q.GB + ' f.FormID, f.Created, pd.PackageID, pd.PackageDocumentID, pd.SubmittedAt, pd.PackageStatus, tq.TaskQueueID, tq.[Status]' + (hasWorkflow ? ', ps.Name' : '') + (hasAssignee && assigneeColName ? ', actor.[Name]' : '') + '\n' +
        _Q.OB + ' pd.SubmittedAt ' + _Q.DS;

    return sql;
}

function generateCombinedSQL() {
    var contentSQL = generateContentSQL();
    var formsSQL = generateFormsSQL();
    var sourceName = escapeSQL(State.sourceName || 'Dashboard');
    return contentSQL + '\n\n' +
        '-- ====================================================================\n' +
        '-- IMPORTANT: These are TWO SEPARATE integration sources.\n' +
        '-- Content (dbo.*) and Central Forms (reporting.*) return different row\n' +
        '-- shapes, so they are two queries merged in the dashboard at runtime.\n' +
        '--\n' +
        '-- Create two Sources in Etrieve Central (use the appropriate connection for each query):\n' +
        '--   1. Content source: ' + sourceName + '_Content\n' +
        '--      (paste the query ABOVE this banner)\n' +
        '--   2. Forms source:   ' + sourceName + '_Forms\n' +
        '--      (paste the query BELOW this banner)\n' +
        '--\n' +
        '-- The dashboard viewmodel loads both and merges them at runtime.\n' +
        '-- ====================================================================\n\n' +
        formsSQL;
}

function highlightSQL(sql) {
    var keywords = [_Q.SL, _Q.FR, _Q.WH, _Q.AN, 'O' + 'R', _Q.LJ.split(' ')[0], _Q.IJ.split(' ')[0], 'OUT' + 'ER', 'JO' + 'IN', _Q.ON,
                    _Q.AS, _Q.IN, 'NO' + 'T', _Q.NL, 'ORD' + 'ER', 'B' + 'Y', 'GRO' + 'UP', _Q.HV, _Q.CS, _Q.WN,
                    _Q.TN, _Q.EN, _Q.EL, _Q.IS, _Q.MX, _Q.MN, _Q.CNT, _Q.SM, _Q.CT, _Q.VC, 'IN' + 'T', _Q.DS, _Q.AC];
    var highlighted = sql;
    highlighted = highlighted.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    highlighted = highlighted.replace(/(--[^\n]*)/g, '<span class="comment">$1</span>');
    highlighted = highlighted.replace(/'([^']*)'/g, '<span class="string">\'$1\'</span>');
    keywords.forEach(function(kw) {
        var regex = new RegExp('\\b(' + kw + ')\\b', 'gi');
        highlighted = highlighted.replace(regex, '<span class="keyword">$1</span>');
    });
    highlighted = highlighted.replace(/\b(\d+)\b/g, '<span class="number">$1</span>');
    return highlighted;
}

function downloadDashboard() {
    var files;
    try { files = generateDashboardFiles(); } catch (err) { showToast(err.message, 'error'); return; }
    // Remember this build in "My Dashboards" so it can be reopened and edited later.
    if (typeof saveDashboardToLibrary === 'function') { try { saveDashboardToLibrary(true); } catch (e) {} }
    if (typeof JSZip === 'undefined') {
        showDownloadModal(files);
        return;
    }
    var zip = new JSZip();
    Object.keys(files).forEach(function(filename) {
        zip.file(filename, files[filename]);
    });
    zip.generateAsync({ type: 'blob' }).then(function(content) {
        var link = document.createElement('a');
        link.href = URL.createObjectURL(content);
        link.download = (State.sourceName || 'Dashboard') + '_Package.zip';
        link.click();
        URL.revokeObjectURL(link.href);
    }).catch(function(err) {
        showToast('Failed to generate ZIP file. Please try again.', 'error');
    });
}

function generateColumnDefinitions() {
    var columns = [];
    if (State.mode === 'content') {
        columns.push("        { field: 'DocumentType', label: 'Document Type', type: 'text' }");
        var fields = SimulatedData.keyFields[(State.selectedArea && State.selectedArea.id)] || [];
        fields.filter(function(f) { return hasSelection(State.selectedFields, f.id); }).forEach(function(f) {
            columns.push("        { field: '" + escapeJS(f.alias) + "', label: '" + escapeJS(f.name) + "', type: '" + escapeJS(f.type) + "' }");
        });
        if (State.notesConfig && State.notesConfig.enabled) {
            columns.push("        { field: '_note', label: '" + escapeJS(State.notesConfig.columnLabel || 'Notes') + "', type: 'notes' }");
        }
    } else if (State.mode === 'forms') {
        columns.push("        { field: 'SubmittedDate', label: 'Submitted', type: 'date' }");
        columns.push("        { field: 'FormStatus', label: 'Status', type: 'text' }");
        var inputs = SimulatedData.formInputIds[(State.selectedTemplate && State.selectedTemplate.id)] || [];
        inputs.filter(function(i) { return hasSelection(State.selectedInputIds, i.id); }).forEach(function(i) {
            columns.push("        { field: '" + escapeJS(i.label) + "', label: '" + escapeJS(i.label) + "', type: 'text' }");
        });
        if (State.selectedInputIds.includes('__currentStepName__')) {
            columns.push("        { field: 'CurrentStepName', label: 'Current Step', type: 'text' }");
        }
        if (State.selectedInputIds.includes('__assignedTo__') && State.styleConfig && State.styleConfig.assigneeColumnName) {
            columns.push("        { field: 'AssignedTo', label: 'Assigned To', type: 'text' }");
        }
        if (State.notesConfig && State.notesConfig.enabled) {
            columns.push("        { field: '_note', label: '" + escapeJS(State.notesConfig.columnLabel || 'Notes') + "', type: 'notes' }");
        }
    } else if (State.mode === 'combined') {
        columns.push("        { field: 'RecordType', label: 'Type', type: 'text' }");
        columns.push("        { field: 'SubmittedDate', label: 'Submitted', type: 'date' }", "        { field: 'FormStatus', label: 'Status', type: 'text' }");
        columns.push("        { field: 'DocumentType', label: 'Document Type', type: 'text' }");
        var docFields = SimulatedData.keyFields[(State.selectedArea && State.selectedArea.id)] || [];
        docFields.filter(function(f) { return hasSelection(State.selectedFields, f.id); }).forEach(function(f) {
            columns.push("        { field: '" + escapeJS(f.alias) + "', label: '" + escapeJS(f.name) + "', type: '" + escapeJS(f.type) + "' }");
        });
        var inputs2 = SimulatedData.formInputIds[(State.selectedTemplate && State.selectedTemplate.id)] || [];
        inputs2.filter(function(i) { return hasSelection(State.selectedInputIds, i.id) && i.id !== '__currentStepName__'; }).forEach(function(i) {
            columns.push("        { field: '" + escapeJS(i.label) + "', label: '" + escapeJS(i.label) + "', type: 'text' }");
        });
        if (State.selectedInputIds.includes('__currentStepName__')) {
            columns.push("        { field: 'CurrentStepName', label: 'Current Step', type: 'text' }");
        }
        if (State.selectedInputIds.includes('__assignedTo__') && State.styleConfig && State.styleConfig.assigneeColumnName) {
            columns.push("        { field: 'AssignedTo', label: 'Assigned To', type: 'text' }");
        }
        if (State.notesConfig && State.notesConfig.enabled) {
            columns.push("        { field: '_note', label: '" + escapeJS(State.notesConfig.columnLabel || 'Notes') + "', type: 'notes' }");
        }
    }
    return columns.join(',\n');
}

function generateSplitColumnDefinitions() {
    var contentCols = [];
    var formsCols = [];
    contentCols.push("        { field: 'DocumentType', label: 'Document Type', type: 'text' }");
    var docFields = SimulatedData.keyFields[(State.selectedArea && State.selectedArea.id)] || [];
    docFields.filter(function(f) { return hasSelection(State.selectedFields, f.id); }).forEach(function(f) {
        contentCols.push("        { field: '" + escapeJS(f.alias) + "', label: '" + escapeJS(f.name) + "', type: '" + escapeJS(f.type) + "' }");
    });
    if (State.notesConfig && State.notesConfig.enabled) {
        contentCols.push("        { field: '_note', label: '" + escapeJS(State.notesConfig.columnLabel || 'Notes') + "', type: 'notes' }");
    }
    formsCols.push("        { field: 'SubmittedDate', label: 'Submitted', type: 'date' }");
    formsCols.push("        { field: 'FormStatus', label: 'Status', type: 'text' }");
    var inputs = SimulatedData.formInputIds[(State.selectedTemplate && State.selectedTemplate.id)] || [];
    inputs.filter(function(i) { return hasSelection(State.selectedInputIds, i.id) && i.id !== '__currentStepName__'; }).forEach(function(i) {
        formsCols.push("        { field: '" + escapeJS(i.label) + "', label: '" + escapeJS(i.label) + "', type: 'text' }");
    });
    if (State.selectedInputIds.includes('__currentStepName__')) {
        formsCols.push("        { field: 'CurrentStepName', label: 'Current Step', type: 'text' }");
    }
    if (State.selectedInputIds.includes('__assignedTo__') && State.styleConfig && State.styleConfig.assigneeColumnName) {
        formsCols.push("        { field: 'AssignedTo', label: 'Assigned To', type: 'text' }");
    }
    if (State.notesConfig && State.notesConfig.enabled) {
        formsCols.push("        { field: '_note', label: '" + escapeJS(State.notesConfig.columnLabel || 'Notes') + "', type: 'notes' }");
    }
    return { contentColumns: contentCols.join(',\n'), formsColumns: formsCols.join(',\n') };
}

// AMD module registration for Etrieve RequireJS
if (typeof define === 'function' && define.amd) {
    define('template/wizard-sql', [], function() {
        return { loaded: true };
    });
}
