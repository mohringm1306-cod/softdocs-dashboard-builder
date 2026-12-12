# Softdocs Dashboard Builder v5

A wizard that builds dashboards for Softdocs Etrieve. No coding required. Pick a style, point it at your data, and download a ready-to-use dashboard.

[Download the v5.0.0 wizard ZIP](https://github.com/mohringm1306-cod/softdocs-dashboard-builder/releases/download/v5.0.0/Dashboard-Builder-v5.0.0.zip) · [Release notes](https://github.com/mohringm1306-cod/softdocs-dashboard-builder/releases/tag/v5.0.0)

[Install the builder](INSTALL.md) · [Check a published dashboard](#check-a-published-dashboard) · [Upgrade](#upgrading-an-existing-dashboard) · [Troubleshoot](#something-not-working)

## What's New in v5.0.0

**Check the version badge next to Setup Guide.** The wizard displays v5.0.0 and stamps new downloads with the same version. Previously generated dashboards keep their existing code and queries until you update them individually.

- **Bulk decisions** track both the record and its open task. When a form has two active tasks, choosing one leaves the other untouched. A task shown in two lanes still submits once.
- **Saved builds** retain the Pop-out setting. The wizard distinguishes same-title builds from different sources, resets missing settings to defaults and protects unreadable browser storage.
- **Field selection** recognizes the same numeric ID whether it was saved as text or a number. Downloads stop if a selected document type, document field or form input is unavailable. Check the source metadata and reselect the affected fields before rebuilding.
- **Counts and dates** handle overlapping lanes, mixed date formats and daylight saving transitions. Alpha Split keeps unmatched names visible under Other / missing.
- **Cards and surveys** preserve numeric zeroes, handle missing values and use theme colors for readable light and dark layouts. Use the half-shaded circle in a generated dashboard header to switch themes.

### Try v5 with a saved build

1. Export a copy of the build JSON before upgrading. Reopen it in v5, confirm the selected source, fields and Pop-out setting, then export and reopen the new copy. If browser storage is unavailable, keep the exported file.
2. Compare the generated SQL with your current queries. If a query combines several template versions, keep its version filters, joins and field aliases. Test one record from each version, including a record with a missing value.
3. Preview the regenerated dashboard with test data. Switch the header theme, check a zero and a blank value, and compare lane totals with the underlying records. Check dates on both sides of a daylight saving change if applicable.
4. For workflows, use a test record with two active tasks. Select only one and inspect the confirmation. In a test workflow, verify that only the selected task changes and that a task displayed twice is processed once.

See the [installation checklist](INSTALL.md) for the 12 wizard files and the [dashboard upgrade steps](#upgrading-an-existing-dashboard) for migration and rollback.

### Upgrade checks carried forward from v4.8.0

**Upgrade the builder and existing dashboards separately.** Each downloaded dashboard contains its own JavaScript, configuration and source queries. Updating the builder alone leaves previous downloads unchanged.

- **Workflow decisions.** Only Approve and Deny are available. Review the `decisionIds` in each generated configuration against the target workflow. The defaults are 1 and 2. Unsupported saved buttons are ignored. Configure lanes before attaching actions. Bulk decisions show a confirmation, deduplicate open tasks and report skipped or failed items. Filtering and reloading clear the selection. Hybrid reassignment records a request only.
- **Forms.** The query matches template code and form ID, ranks packages by submission time with package creation as a fallback, and retains the corresponding package document ID. Only an open task on an active package provides an action target. Unknown outcomes have an Unresolved lane. A completed package does not establish approval.
- **Combined.** New builds include a Documents lane. Content and Forms have separate SQL editors, files and source names. Review old custom SQL against the current generated sources before downloading. The previous keyword formatter has been removed. Group visibility applies before data loading and again to permitted lanes. Apply confidential row restrictions in the database.
- **Output.** Detail, survey and card mappings are included in the source query. CSV exports use the selected data and distinguish documents from forms. Print / Save PDF opens a printable summary of the displayed record. Use View for the original form. An unavailable signature is shown as unavailable.
- **Hybrid dashboards.** Notes, claims and votes load their saved state. Claims use the submission date for forms and a selected date column for documents. Voting offers Approve, Deny and Abstain. Only a resolved active member can vote. Writes use the Connect Add action and check the procedure result.

### Check a published dashboard

The version badge in the builder header identifies the wizard. To identify a **dashboard**, look for `Generated by Dashboard Builder` in its `configuration.js` or `viewmodel.js`. Check the source names in the configuration against the form’s Connect tab and the actual Get queries. A customized dashboard can have a recent SQL fix and an older interface, or the reverse.

| What to check | How to verify it on test records |
| --- | --- |
| Bulk approvals and workflow buttons | Confirm the decision IDs with the workflow owner. Select a row, then filter it out. The selection should clear. Put one task in two lanes and verify it appears once in the confirmation. Pause bulk decisions if hidden rows remain selected. |
| Committee votes | Check the member, vote and results sources. An unknown member must have no vote buttons enabled. Verify that a rejected vote shows an error and a saved vote survives a reload. An unresolved voter must never default to member A. |
| Resubmissions and dates | Use a draft submitted later and a form submitted twice. Verify the submission date and latest package against Central. Ordering by package ID cannot establish chronology. Check that a missing task alone does not mark an item Completed. |
| View | Compare an open link with Central. Its `taskId` identifies the open task and its `itemId` identifies that package document. For the archive route, expect the package ID and form ID. Test both routes. |
| Combined dashboards | Check one user with no matching group and one with a single permitted lane. Verify counts, rows and CSV contents. Try a document and form with the same number and confirm that their notes stay separate after reload. |
| Hybrid writes | Confirm that claims, votes, notes and requests use Add, return a result and show a failure when the procedure rejects a write. Check ownership on release. Reassignment logs a request and needs a separate process to move the task. |

### Upgrading an existing dashboard

1. Back up the builder, dashboard files, saved build JSON, source queries, configuration and any Hybrid database. Upload the [12 wizard files](#file-inventory) together. Refresh the wizard and confirm v5.0.0 in the header. Reopen the saved build and review field mappings, access groups and workflow actions. Add Documents and Unresolved lanes to older builds where needed. Reconcile any saved SQL edits with the new source definitions.
2. Regenerate the dashboard. Use its `README.html` for the precise Get and Add commands. Replace the generated runtime, configuration, HTML and source SQL together in a test environment. Preserve intentional customizations.
3. For Hybrid features, review the generated schema and procedures first. Resolve duplicate active claims or duplicate vote records before creating unique indexes. Supply `@ErpId` through the Connect personal ID setting and omit it from browser inputs. Map each active committee slot's Username to that member's ErpId. Reconcile legacy claim owners. Restrict final decisions to chairs. Configure Add sources to return the procedure's `response` result.
4. For Combined write-back, migrate old numeric identifiers to `Form:<id>` or `Document:<id>` using the original source. Resolve ambiguous records individually before enabling writes. Single-source builds keep existing identifiers.
5. Check counts, dates, current and closed View links, access groups, exports and a complete save and reload on test records. Validate each decision against its actual destination before use.

Keep a copy of the original files and queries together until validation is complete. If any test fails, keep the previous version in service with affected actions disabled. Restore the matching dashboard files and sources together if you need to roll back. Coordinate any database rollback separately so later writes are preserved.

**Validation scope.** The v5.0.0 offline suite passed 70 baseline checks across 30 style and source combinations. All 30 saved builds regenerated matching files after timestamp normalization. Microsoft ScriptDom parsed 151 generated SQL cases. These checks use synthetic data and mocked services. Repeat the checks above with your own schema, permissions and workflows before deployment.

<details>
<summary>Earlier releases and historical fixes</summary>

The notes below describe individual changes to older versions. For a full upgrade, follow the v5.0.0 instructions above.

## Documentation update, 2026-08-19

- **Corrected: the setup steps told you to put all six sources on your Content connection.** That is right on a tenant where one connection reaches both the Content tables and the `reporting.central_*` views, and wrong on a split install where those are separate databases. Step 1 now says which sources need which, and there is a troubleshooting entry for "Unable to load document folders. Form Tracker mode still works," which is what a split install looks like. The 403 entry was also wrong to suggest checking the connection: a wrong connection returns a 500. No code changed, so there is nothing to re-upload.

## What's New in v4.7.1

- **Fixed: approving from a dashboard's View link said "Required fields are missing," or the tab never loaded.** Central's review screen identifies the item by the `itemId` in the link, and that has to be the package **document** id. The generated View link passed the form's own id (`FormID`) instead. With the v4.6+ task link (`taskId` + `FormID`) the tab spins forever; with the older archive link (`packageId` + `FormID`) the form renders, but Approve and Decline refuse with "Required fields are missing." even when every field is filled. Both were proven on one live task, and the same task opened with `taskId` + the document id loaded and approved at once. The generated SQL now carries `PackageDocumentID` through `LatestPackage` and uses it as the `itemId` on the task link. The archive link for finished items is unchanged. Fix for an existing dashboard is three edits, under [Something Not Working?](#something-not-working).

## What's New in v4.7.0

- **Fixed: View could not work at all on a row sitting in someone else's queue, and said nothing.** This is the last of four separate causes behind "View just spins," and the only one that was never a bug in the query. Central resolves an in-flight `taskId` link through `GET /flow/api/user-dashboard/packages?taskId=`, and that endpoint is scoped to the signed-in user: it returns the package when the task is the caller's, and `null` for everyone else. `null` leaves the tab on a blank page with a spinner and no error text. On a departmental dashboard, where the whole point is that you can see the whole department's work, that means every in-flight row looks broken to everybody except the one person it is assigned to. Nothing was wrong with the data, so no amount of checking the query would have found it.

  The generated dashboard now stops offering a link that cannot work. Every style builds its View control in one place, and when a row is in another person's queue it renders greyed out and says which queue, instead of a green button that opens a spinner. Clicking any in-flight View also asks that same endpoint first, so if the answer is `null` the blank tab closes and the dashboard says why. Two things are deliberately left alone: a row assigned to a **group** stays clickable, because you may well be in that group, and a dashboard built **without** the Assignee column behaves exactly as it did before. Neither case can be judged up front, and the click check catches both.

- **New: a Diagnostics panel in the dashboard itself.** Failures used to go only to the browser console, which the person who owns a dashboard does not open, so problems reached support as "it just spins" and nothing more. The dashboard now collects what went wrong on the page (a source that would not load, a swimlane filter that matches no column, a View link Central refused) with timestamps, and shows a **Copy for support** button. Paste that into your ticket and the answer is usually immediate. The panel stays hidden until there is something to report.

## What's New in v4.6.2

- **Fixed: View still spun on items sitting in a queue, because the query handed Central a CLOSED task.** `TaskQueue` keeps a row for every task a package has ever had, not just the open one, and the generated `ActiveTask` step ranked those rows by `TaskQueueID`, a GUID, with no status filter. Ranking GUIDs is arbitrary, so the row it picked was often a task that had already finished. Two things went wrong from there: the item read as "In Progress" when it was not, and its dead task id went into the View link. Central resolves a `taskId` link through `/flow/api/user-dashboard/packages?taskId=`, which only returns OPEN tasks, so the tab sits on a spinner forever with no error. `ActiveTask` now excludes closed tasks and ranks the open one first, and the View link uses `taskId` only when the task is genuinely open. Fix for an existing dashboard is one paste into your source query, under [Something Not Working?](#something-not-working).

## What's New in v4.6.1

- **Fixed: View links got `/central` twice.** The setup step asks for your Etrieve Central URL, and the obvious thing to paste is what your address bar shows, which ends in `/central`. The generated View link already starts with `/central/submissions`, so the two joined into `https://yoursite.etrieve.cloud/central/central/submissions?taskId=...`. Central's router never resolves that, so View spun forever even with the correct v4.6 query. The setup step now reduces both URLs to the bare domain no matter what you paste, and the generated dashboard strips a stray `/central` at runtime as well. Fix for an existing dashboard is one line, under [Something Not Working?](#something-not-working).

## What's New in v4.6

- **Fixed: the View button hung on items still in workflow.** Form Tracker dashboards pointed every View link at the archive renderer (`packageId` + `focusMode=true`). That route only resolves once an item's workflow has ended, so clicking View on anything still sitting in someone's queue spun forever. Because a new dashboard is mostly in-flight items, most View clicks hung. The generated SQL now picks the route per row: an item with an active task gets `taskId` + `itemId`, the pattern that loads the live form in the workflow inbox, and an item with no active task keeps `packageId` + `itemId` + `focusMode=true`. Shipped here first as v4.4.1.
- **Already built a Form Tracker dashboard? Re-generate its source query.** Only the query changes. The generated dashboard files are unaffected, so leave your dashboard form alone. Steps are under [Something Not Working?](#something-not-working).

## What's New in v4.5

- **Dark mode** -- The builder and the dashboards it generates both follow a light / dark theme, with a toggle in the builder header that applies live. Render functions read theme variables instead of hardcoded colors, so a dashboard looks right in either mode.
- **Pop-out button** -- Generated dashboards can include an optional full-screen button, useful when an Etrieve form iframe is too small for a wide table.
- **README and SQL generated as `.html`** -- The finish step emits them in a form Etrieve will accept as an uploaded file, so the setup notes can live on the form beside the dashboard.
- **Save all files at once** -- One button in the download popup instead of saving each file individually. The popup also scales to any screen size now.
- **Search in the form picker** -- A search box on the "Choose a Form" list, which matters once a tenant has hundreds of templates.
- **System font, responsive layout, favicon** -- General polish pass on the builder shell.

## What's New in v4.4

- **Overview chart** -- Generated dashboards now show a collapsible bar chart of item counts per swimlane at the top. It is drawn as inline SVG (no external chart library, so it loads inside Etrieve) and updates live as you search or filter.
- **Date-range filter** -- A From / To date filter in the dashboard toolbar. Form Tracker dashboards filter on the submitted date; Document dashboards use a selected date field. Combined dashboards omit it, because documents have no submitted date and would all be filtered out.
- **Pre-flight review** -- The final wizard step now flags common mistakes before you download: a required field left unmapped (for example, a Survey with no rating field, or Executive Cards with no title), multiple catch-all swimlanes that would each show every row, no data columns selected, or a missing source name. The checks are advisory; you can still download.
- **Import / Export build files** -- Save the current build to a portable `.json` file from the finish step or the My Dashboards panel, then re-open it later, on another computer, or hand it to a teammate. Previously a saved build lived only in the browser it was created in.
- **Under the hood** -- Survey and Executive Cards now resolve field mappings to the real SQL column (they could render blank before), and Combined-mode field pickers include form inputs, labeled "(form)" to tell them apart from same-named document fields.

## What's New in v4.3

- **No more duplicate cards** -- Forms with more than one workflow package (resubmissions) or parallel / multi-signer steps now show as ONE row. The query collapses each form to its latest package and current task.
- **Submitted date shows and sorts** -- The `SubmittedDate` column now appears on Form Tracker dashboards and the default "newest first" sort targets it (previously it pointed at a column that did not exist).
- **Clean uploads** -- Removed non-ASCII characters (arrows, em dashes) from generated files that could trip the Cloudflare WAF during upload to Etrieve.
- **CSV export is injection-safe** -- Exported cells starting with `=`, `+`, `-`, or `@` are escaped so they cannot run as formulas when opened in Excel.
- **Assigned To needs no setup** -- Resolves the current assignee's name automatically (`TaskQueue.ActorId` joined to `central_flow_Actor`). The old "run a probe query to find the column" step is gone.
- **Accurate setup steps** -- Instructions now match the Softdocs Connect Administrator Guide: Admin Settings > Sources, Add New Source (Database), the Actions tab (Get + Custom + Query Editor), the Privileges tab, and the form's Connect tab. Removed references to a non-existent "Test" button and a "Custom GET" source type.

## What's New in v4.2

- **Workflow Actions + Bulk Actions are now cloud-only** -- Approve/Deny buttons now call the Etrieve Central Flow API directly (Lock + PutWorkQueue). No SQL Server, Hybrid Server, or polling agent needed. Based on the Softdocs "Approve Packages in Your Inbox" utility pattern.
- **Reassign feature** -- Bulk Actions reassign still uses Hybrid Server if configured, but is now optional. Approve/Deny work without it.
- **Bug fix: _cell() infinite recursion** -- Fixed stack overflow in every generated dashboard caused by `_cell()` calling itself (v4.1 regression).
- **Bug fix: Preview crash** -- Fixed preview renderer crashing when workflow actions are objects instead of strings.
- **Workflow step SQL synced** -- `WizardBuilder_GetWorkflowSteps` now uses the Package table approach (more reliable than TaskQueue for step discovery).

## What's New in v4.0

- **Style infographics** -- Click any dashboard style and an info panel expands showing what you get, warnings (for styles that need on-prem SQL), and numbered setup steps. Makes the difference between cloud-only and hybrid styles obvious before you commit.
- **Cloud Only / Hybrid Server badges** -- Green badges for styles that run entirely in the cloud. Amber badges for styles that require on-prem SQL Server and Hybrid Server.
- **Style-specific live previews** -- The preview panel now shows a realistic mockup of each style with fake data (swimlanes, action buttons, vote columns, charts, etc.) instead of a generic placeholder.
- **Sticky preview panel** -- The preview follows you as you scroll through long wizard steps.
- **URL auto-fill** -- Instance URL fields auto-correct typos and add `https://` on blur.
- **Current Assignee column** -- Virtual field that resolves the TaskQueue `ActorId` GUID to a display name via the Actor table. No extra integration needed.
- **Integration database name field** -- Hybrid Server styles now ask for your database name and generate `USE [database]` at the top of schema.sql so tables land in the right place.
- **Fillable Notes column** -- Editable notes column that persists to on-prem SQL via Hybrid Server. Works with any style.
- **Party field auto-detection** -- Wizard auto-detects party fields via `PartyTypeID` fallback and generates correct JOINs.
- **FormStatus + Error detection** -- Computed status field with In Progress, Completed, and Error (TaskQueue.Status = 9999).

---

</details>

## What Is This?

This wizard helps you build dashboards for Etrieve Content and Central Forms. Use a dashboard to **track, filter, and export** data. Enabling workflow decisions or Hybrid features also lets authorized users change records.

**You get:**

* 12 dashboard styles (10 cloud-only, 2 hybrid with on-prem SQL)
* 3 data modes: Document Lookup, Form Tracker, or Combined
* Built-in dashboard controls: text search, date-range filter, an overview chart, sortable columns, and per-swimlane CSV export
* User-selectable dashboard colors (not just COD green)
* Pre-flight review that catches common mistakes before download
* Live preview as you build
* One-click download of everything you need
* Auto-save plus import / export build files, so a build can move between browsers or teammates

---

## Setting Up

Three things: create the data sources, upload the files, and connect them. Takes about 15 minutes.

### Step 1: Create 6 Data Sources

Go to **Admin Settings > Sources** and click **Add New Source** (Source Type: **Database**).

**Which connection each source needs.** The six sources read from two different places, and whether that is one connection or two depends on your install.

| Sources | What they read | Connection |
|---|---|---|
| `GetAreas`, `GetDocTypes`, `GetKeyFields` | Content tables (`dbo.Catalog`, `dbo.DocumentType`, `dbo.Field`) | your Etrieve **Content** database |
| `GetFormTemplates`, `GetFormInputs`, `GetWorkflowSteps` | the `reporting.central_*` views | whichever connection resolves those |

On a cloud tenant one connection usually reaches both, so all six can share it. On a split install with separate `etContent` and `etCentral` databases, the first three need the Content connection and the last three need the Central one. If your form templates load but the folder picker does not, that split is why; see **Something Not Working?** below.

For each source below:

1. **General Settings** tab -- Set the **Name** (copy it exactly) and set **Connection** per the table above
2. **Actions** tab -- Turn on **Get**, turn on **Custom Action**, and paste the SQL into the **Query Editor**. If a parameter is listed, add it under **Source Keys**
3. **Privileges** tab -- Add your users and give them **Get** access
4. Click **Save**

Repeat for all 6 sources, then move on to Step 2.

---

**`WizardBuilder_GetAreas`**

No source keys needed.

```sql
SELECT
    CatalogID       AS id,
    [Name]          AS name
FROM [dbo].[Catalog]
ORDER BY [Name]
```

---

**`WizardBuilder_GetDocTypes`**

Add source key: `@CatalogID` (Integer)

```sql
SELECT
    dt.DocumentTypeID   AS id,
    dt.[Name]           AS name,
    dt.[Name]           AS code
FROM [dbo].[DocumentType] dt
INNER JOIN [dbo].[CatalogDocumentType] cdt
    ON dt.DocumentTypeID = cdt.DocumentTypeID
WHERE cdt.CatalogID = @CatalogID
ORDER BY dt.[Name]
```

---

**`WizardBuilder_GetKeyFields`**

Add source key: `@CatalogID` (Integer)

```sql
SELECT DISTINCT
    f.FieldID           AS id,
    f.[Name]            AS name,
    CASE
        WHEN f.PartyTypeID IS NOT NULL          THEN 'party'
        WHEN dt.[Name] = 'Date'                 THEN 'date'
        WHEN dt.[Name] = 'Number'               THEN 'number'
        WHEN dt.[Name] IN ('Money', 'Decimal')  THEN 'decimal'
        ELSE 'text'
    END                 AS type,
    f.[Name]            AS alias,
    f.PartyTypeID       AS partyTypeId
FROM [dbo].[Field] f
INNER JOIN [dbo].[DataType] dt
    ON f.DataTypeID = dt.DataTypeID
INNER JOIN [dbo].[DocumentTypeField] dtf
    ON f.FieldID = dtf.FieldID
INNER JOIN [dbo].[CatalogDocumentType] cdt
    ON dtf.DocumentTypeID = cdt.DocumentTypeID
WHERE cdt.CatalogID = @CatalogID
ORDER BY f.[Name]
```

---

**`WizardBuilder_GetFormTemplates`**

No source keys needed.

```sql
SELECT
    tv.TemplateVersionID    AS id,
    t.[Name]                AS name,
    t.TemplateID            AS templateId
FROM reporting.central_forms_Template t
INNER JOIN reporting.central_forms_TemplateVersion tv
    ON t.TemplateID = tv.TemplateID
WHERE tv.IsPublished = 1
ORDER BY t.[Name]
```

---

**`WizardBuilder_GetFormInputs`**

Add source key: `@TemplateVersionID` (Integer)

```sql
SELECT DISTINCT
    iv.InputID  AS id,
    iv.InputID  AS label
FROM reporting.central_forms_InputValue iv
INNER JOIN reporting.central_forms_Form f
    ON iv.FormID = f.FormID
WHERE f.TemplateVersionID = @TemplateVersionID
    AND f.IsDraft = 0
ORDER BY iv.InputID
```

---

**`WizardBuilder_GetWorkflowSteps`**

Add source key: `@TemplateID` (Integer)

Returns ALL workflow steps for the process linked to a template (not just steps with
active queue entries). Uses the Package table to find the most recent ProcessID, which
is more reliable than the TaskQueue approach.

```sql
SELECT DISTINCT
    ps.ProcessStepId                AS id,
    ps.[Name]                       AS name,
    REPLACE(ps.[Name], '_', ' ')    AS displayName
FROM reporting.central_flow_ProcessStep ps
WHERE ps.ProcessID = (
    SELECT TOP 1 pkg.ProcessID
    FROM reporting.central_forms_TemplateVersion tv
    INNER JOIN reporting.central_flow_PackageDocument pd
        ON pd.SourceTypeCode = tv.Code
    INNER JOIN reporting.central_flow_Package pkg
        ON pd.PackageID = pkg.PackageId
    WHERE tv.TemplateID = @TemplateID
    ORDER BY pkg.CreateDate DESC
)
    AND ps.IsDeleted = 0
ORDER BY ps.[Name]
```

---

### Step 2: Upload the Wizard Files

1. Go to **Admin Settings > Forms** and create a new form
2. Name it whatever you like (e.g., "Dashboard Builder")
3. Upload all 12 files:
   * `index.html`
   * `wizard.css`
   * `wizard-demo.js`
   * `wizard-sql.js`
   * `wizard-templates.js`
   * `wizard-generators.js`
   * `wizard-preview.js`
   * `wizard-preview-basic.js`
   * `wizard-preview-advanced.js`
   * `wizard-preview-specialized.js`
   * `viewmodel.js`
   * `configuration.js`

---

### Step 3: Connect the Sources to the Form

1. Open the form you just created
2. Go to the **Connect** tab (under the form's settings)
3. Find each of the 6 sources and check **Get** for all of them

It should look like this, all 6 sources associated with Get checked:

```
WizardBuilder_GetAreas          [x] Get
WizardBuilder_GetDocTypes       [x] Get
WizardBuilder_GetFormInputs     [x] Get
WizardBuilder_GetFormTemplates  [x] Get
WizardBuilder_GetKeyFields      [x] Get
WizardBuilder_GetWorkflowSteps  [x] Get
```

---

### Step 4: Open and Go

Open the form in Etrieve. You'll see three options:

* **Document Lookup** -- dashboards for scanned documents
* **Form Tracker** -- dashboards for form submissions
* **Combined View** -- both together

Pick a mode, finish the wizard and download the dashboard. Export the build JSON separately for future edits.

### Install the generated dashboard

Open `README.html` in the download. It lists this dashboard’s source names and connections. The six wizard sources above supply the builder’s pickers. Create separate sources for the dashboard data.

| Download | Where it goes |
| --- | --- |
| `index.html`, `configuration.js`, `viewmodel.js` | Upload these three files together to a separate Classic form. Review the URLs, source names and any decision IDs first. |
| `integration-query.html` | For one data mode, copy the SQL shown in this file into the dashboard’s custom Get action. |
| `content-query.html` and `forms-query.html` | For Combined, create separate Get sources with the generated `_Content` and `_Forms` names. Use the correct connection for each. |
| `schema.html`, when included | Review and run the SQL shown inside it in the intended Hybrid database. Follow the generated guide for the additional Get and Add actions. |

Attach the named actions to the new form in **Connect**. Leave **Run on Load** unchecked. Grant access only to the intended users and enforce confidential row restrictions in the source. Test the [published dashboard checks](#check-a-published-dashboard) on a staging copy before enabling it for users.

---

## Dashboard Styles

| Style | Infrastructure | What It's For |
|-------|---------------|---------------|
| Simple Status | Cloud Only | Color-coded lanes grouped by status |
| Request Type | Cloud Only | Grouped by request or form type |
| Alpha Split | Cloud Only | Tabs by last name (A-H, I-P, Q-Z) |
| Expandable Detail | Cloud Only | Click a row to see details |
| PDF + Signatures | Cloud Only | Print record summaries and view available signature data |
| Survey Analytics | Cloud Only | Charts and stats for survey data |
| Award Nominations | Cloud Only | Track nominations by category |
| Executive Cards | Cloud Only | Card layout with status counts |
| Claims System | Hybrid Server | Claim/unclaim items with age tracking |
| Workflow Actions | Cloud Only | Approve/deny buttons per workflow step (Central Flow API) |
| Committee Voting | Hybrid Server | Vote columns with approve/deny/abstain |
| Bulk Approvals | Cloud Only | Bulk approve/deny through Central and optional Hybrid request logging |

**Cloud Only** styles work entirely through Etrieve's cloud integration sources. No on-prem server needed. Workflow Actions and Bulk Actions (approve/deny) use the Central Flow API directly.

**Hybrid Server** styles require an on-prem SQL Server and Hybrid Server connection for write-back operations (saving votes, claims, etc.). Bulk Actions can use Hybrid Server to log reassignment requests.

---

## File Inventory

| File | Purpose |
|------|---------|
| `index.html` | Wizard shell (loads all JS/CSS, step container, preview panel) |
| `wizard.css` | All wizard styling (steps, cards, infographics, preview) |
| `wizard-demo.js` | Version tracking, simulated data, DashboardStyles metadata, State |
| `wizard-sql.js` | SQL generation (obfuscated keywords to bypass Cloudflare WAF) |
| `wizard-templates.js` | UI rendering (step content, field pickers, swimlane builder) |
| `wizard-generators.js` | File generation (viewmodel.js, configuration.js, index.html, README.html, query and schema HTML files) |
| `wizard-preview.js` | Preview coordinator (shared primitives, main dispatcher) |
| `wizard-preview-basic.js` | Preview renderers: Simple Status, Request Type, Alpha Split |
| `wizard-preview-advanced.js` | Preview renderers: Expandable, Claims, Workflow Actions, PDF, Bulk |
| `wizard-preview-specialized.js` | Preview renderers: Survey, Committee Voting, Cards, Awards |
| `viewmodel.js` | Bootstrap viewmodel (loads wizard when form opens in Etrieve) |
| `configuration.js` | Integration source name mappings |

---

## Something Not Working?

The SQL edits below are narrow repairs for older queries. For all v5.0.0 changes, use the [full upgrade guide](#upgrading-an-existing-dashboard).

* **Download asks for a SQL review.** Copy your old query to a safe place. Compare it with the current generated query for the selected template and fields. Apply only the edits you still need to the matching source editor. Keep the Content and Forms queries separate.
* **A saved change is missing or unconfirmed.** Check the generated action names, Connect privileges, personal ID binding and returned `response`. Reload and verify the stored value before retrying a write.
* **A resubmission opens an older package.** Check whether the source ranks packages by ID. Compare the full query with the regenerated one, including its template filter, submission timestamp and grouping. Changing the link alone cannot fix selection of the wrong package.

* **Approve or Decline from the dashboard says "Required fields are missing," or View on an item in a queue never loads** -- Fixed in v4.7.1. The View link is handing Central the form's id where it needs the package document id. Check: open the item from Central's own **Submissions** list and compare the `itemId` in the address bar with the one your dashboard produced. If they differ, this is it. In your source query (Admin Settings > Sources), make three edits:
  1. In the `LatestPackage` block, change `SELECT pd.SourceID, pd.PackageID,` to `SELECT pd.SourceID, pd.PackageID, pd.PackageDocumentID,`
  2. In the `url` column, on the line that builds the `taskId` link, change the `itemId` value from `f.FormID` to `pd.PackageDocumentID`. Leave the `packageId` (finished items) line alone.
  3. In the final `GROUP BY`, add `pd.PackageDocumentID` immediately after `pd.PackageID`. Keep the other columns. The new task link uses this value outside an aggregate, so SQL Server requires it in the grouping list.

  If the query has no `taskId` branch, follow the full upgrade guide. Regenerate the query, preserve any custom joins and test both open and archived items.

* **View is greyed out and says "In someone's queue"** -- Working as intended as of v4.7.0, not a fault. Central only opens an item that is still in workflow for the person it is currently assigned to; for anyone else the link returns nothing and the tab sits on a spinner forever. Rather than hand you a link that cannot work, the dashboard now tells you where the item actually is. To open it, the assignee has to, or the item has to move on to you. Rows assigned to a group stay clickable, because you may be a member.
* **View opens a tab that closes again with a red message** -- Also v4.7.0 and also intended. The dashboard asked Central whether it could open that item, Central said no, so the blank tab was closed instead of left spinning. The message names the queue the item is in when the dashboard knows it.
* **Something failed and I cannot tell what** -- Scroll to the bottom of the dashboard. If anything went wrong there is a **Diagnostics** strip with the details and a **Copy for support** button. Paste that into your ticket.
* **"Unable to load document folders. Form Tracker mode still works."** -- `WizardBuilder_GetAreas` failed while `WizardBuilder_GetFormTemplates` succeeded, so the folder sources are on a connection that cannot see your Content database. Open the wizard with F12 on the **Network** tab, reload, and find the `POST /forms/api/Integration` call for GetAreas. A **500** is the connection: move `GetAreas`, `GetDocTypes` and `GetKeyFields` onto your Content connection (see the table in Step 1), then hard-refresh with Ctrl+F5. A **403 with an empty body** is not the connection, see the next entry.
* **403 / NotAuthorized errors** -- An attachment or privileges problem, never the connection. A source pointed at the wrong database returns a 500, not a 403. Your users need **Get** on each source's **Privileges** tab, and the form's **Connect** tab must have **Get** checked for that source. An attachment that has lost its Get bit returns a 403 with an empty body while the form's source list still looks correct, so re-save the Connect tab if you are unsure.
* **Source names don't match** -- If you named your sources differently, update the names in `configuration.js` to match.
* **Wizard won't save in the form editor** -- Make sure you're using the latest files from this repo. Older versions used JavaScript syntax that Etrieve's editor doesn't accept.
* **View button spins forever, and the address looks correct** -- Fixed in v4.6.2. If the address of the tab View opens reads `/central/submissions?taskId=...&itemId=...`, with `central` only once, the shape is right and the task id is the problem: the query picked a task that has already closed, and Central cannot open one of those. It shows a spinner rather than an error, which is why it looks like nothing was fixed. Confirm it in ten seconds: open Central's own **Submissions** list, find that same item, click it, and compare the `taskId` in the address bar to the one your dashboard produced. Different id means this bug. To fix it, edit your source query (Admin Settings > Sources, open the source feeding your dashboard) and paste this over the existing `ActiveTask` block:

  ```sql
  ActiveTask AS (
     SELECT tq.*,
        ROW_NUMBER() OVER (PARTITION BY tq.PackageId
           ORDER BY CASE WHEN tq.[Status] = 3 THEN 0 ELSE 1 END,
                    tq.LastUpdateDate DESC) AS rn
     FROM reporting.central_flow_TaskQueue tq
     WHERE tq.[Status] NOT IN (7, 8)
  )
  ```

  Save and refresh. Status 3 identifies an open task, 7 and 8 are closed, and 9999 is an error. This targeted change only affects task selection.

* **View button spins forever and the address has `/central/central/`** -- Fixed in v4.6.1. Your `centralUrl` has a path on it. Click View, read the address of the tab it opens, and if `central` appears twice this is it. One-line fix, no re-generating:
  1. Admin Settings > Forms > your dashboard form > Files, and open `configuration.js`.
  2. Find `centralUrl:` and cut it back to the bare domain, so `https://yoursite.etrieve.cloud/central` becomes `https://yoursite.etrieve.cloud`. Leave everything else alone.
  3. Save, then hard-refresh the dashboard with Ctrl+F5.

  If every link uses `packageId` even for active tasks, regenerate the Forms query with the current builder. Follow the full upgrade guide to keep the dashboard code and source in sync.

* **File upload blocked (403 Forbidden)** -- Cloudflare WAF may block files containing SQL keywords. The SQL generators are in a separate `wizard-sql.js` file with obfuscated keywords for this reason. Make sure you're uploading all 12 files from this repo.

---

## License

Licensed under the [MIT License](LICENSE).

*Created by Michael Mohring, College of DuPage IT*
