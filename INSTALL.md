# Dashboard Builder v5 installation checklist

Full instructions with screenshots are in the [README](README.md). This is the short version.

**Already have a dashboard?** [Check the published version](README.md#check-a-published-dashboard) and [follow the migration steps](README.md#upgrading-an-existing-dashboard). Installing the builder leaves existing dashboards unchanged.

[Download the v5.0.1 wizard ZIP](https://github.com/mohringm1306-cod/softdocs-dashboard-builder/releases/download/v5.0.1/Dashboard-Builder-v5.0.1.zip). Extract the archive before uploading. It contains the 12 wizard files listed below. For a first installation, also open the [six source scripts](Sources/) and start with the prerequisites.

## Upgrading from v4.8.0 or v5.0.0

1. Back up the wizard files and source definitions. Export any saved builds you want to keep.
2. Replace the 12 files on the existing wizard form together. Keep the six working source connections and their existing permissions. No source changes are required for this wizard upgrade.
3. Publish and refresh the wizard. Complete [the builder checks](#4-check-the-builder) and [test a saved build](README.md#try-v5-with-a-saved-build). If the checks fail, restore the previous files together and verify the original version badge.
4. Review generated dashboards individually before replacing their files or queries. Preserve custom SQL, especially queries that combine several form versions.

## Prerequisites

- [ ] Etrieve Cloud (or on-prem with Hybrid Server)
- [ ] Admin access to Etrieve Central
- [ ] A SQL connection to your Etrieve Content database already configured in Central
- [ ] On a split install, a second connection that resolves the `reporting.central_*` views

## Checklist

### 1. Create Integration Sources

Go to **Admin Settings > Sources** and create these 6 sources (Source Type: **Database**). SQL for each is in the `Sources/` folder.

- [ ] `WizardBuilder_GetAreas` (no source keys)
- [ ] `WizardBuilder_GetDocTypes` (source key: `@CatalogID`, Integer)
- [ ] `WizardBuilder_GetKeyFields` (source key: `@CatalogID`, Integer)
- [ ] `WizardBuilder_GetFormTemplates` (no source keys)
- [ ] `WizardBuilder_GetFormInputs` (source key: `@TemplateVersionID`, Integer)
- [ ] `WizardBuilder_GetWorkflowSteps` (source key: `@TemplateID`, Integer)

For each: enable **Get** + **Custom Action**, paste the SQL, add source keys if listed, and give your users **Get** privileges.

Connection depends on the source. `GetAreas`, `GetDocTypes` and `GetKeyFields` read Content tables (`dbo.Catalog` and friends) and need your **Content** connection. The other three read the `reporting.central_*` views. One connection usually reaches both on a cloud tenant; on a split install they are two. Templates loading but folders not is the sign you have a split, see the README troubleshooting.

### 2. Upload Files

Go to **Admin Settings > Forms**, create a new form, and upload all 12 files:

- [ ] `index.html`
- [ ] `wizard.css`
- [ ] `wizard-demo.js`
- [ ] `wizard-sql.js`
- [ ] `wizard-templates.js`
- [ ] `wizard-generators.js`
- [ ] `wizard-preview.js`
- [ ] `wizard-preview-basic.js`
- [ ] `wizard-preview-advanced.js`
- [ ] `wizard-preview-specialized.js`
- [ ] `viewmodel.js`
- [ ] `configuration.js`

### 3. Connect Sources to Form

Open the form's settings, go to the **Connect** tab, and check **Get** for all 6 `WizardBuilder_*` sources.

### 4. Check the builder

- [ ] Open the builder and confirm v5.0.1 in the header next to Setup Guide.
- [ ] Confirm that the folder and template pickers return the expected choices.
- [ ] Choose a mode and style, finish the wizard, download the dashboard and export the build JSON.

### 5. Install and test the dashboard

- [ ] Open the downloaded `README.html`. Create the listed Get sources from the query files. Combined requires one for Content and one for Forms.
- [ ] For Hybrid features, review the SQL in `schema.html` and the generated Get and Add commands. Configure the server-supplied personal ID wherever the command uses `@ErpId`.
- [ ] Upload `index.html`, `configuration.js` and `viewmodel.js` to a separate Classic form. Attach the named actions on Connect and leave Run on Load unchecked.
- [ ] Verify permissions, dates, open and archived links, exports and any workflow decisions with test records. See the [dashboard installation guide](README.md#install-the-generated-dashboard).

---

**Something not working?** See [Troubleshooting](README.md#something-not-working) in the README.
