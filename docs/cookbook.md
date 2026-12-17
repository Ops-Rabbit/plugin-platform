# Choose a working example

[Documentation index](README.md) · [All starters](starter-reference.md)

Use an empty parent folder. For any recipe copy the [first command](first-plugin.md#1-generate-a-project), replace `status-lab` with a new project name and `basic-readonly` with the starter ID. Enter the new directory, install with `npm install`, then run [the build and test sequence](first-plugin.md#4-build-and-verify). Test counts and ZIP names vary. The Status Lab edits only apply to that lab.

## Add a controlled write

Generate [operational-action](../packages/create-plugin/assets/starters/operational-action/). Compare the action declaration with its handler. Trace the item ID, reason and host-supplied actor. Add a test for a blank reason and verify rejection before a write. [Module 3](training-course.md#module-3-manifest-schema-runtime-registration-and-fail-closed-parity) includes deliberate registration failures.

## Store a tenant record

Use [database-tenant-records](../packages/create-plugin/assets/starters/database-tenant-records/). Match the declared collection to the broker call. Try the same record key with two isolated tenant contexts. Confirm each reads only its own data. Test a missing broker without falling back to local files.

## Build a form and dashboard

Start with [forms-workflow](../packages/create-plugin/assets/starters/forms-workflow/). Locate the root and follow-up definitions. Saving a draft or submitting persists a form. Creating a follow-up or moving stages is a workflow operation. Executing custom code is a plugin action. Test each separately. Publish the pack in Forms on an enabled, licensed host. For reporting, compare [forms-insights](../packages/create-plugin/assets/starters/forms-insights/) and check dashboard drill-through against permitted records.

## Run scheduled work

Open [scheduled-tenant-job](../packages/create-plugin/assets/starters/scheduled-tenant-job/). Trace the job ID and cancellation signal. Test cancellation before work starts, then test a normal run. Before adding external writes, decide how repeated delivery will avoid duplicate effects.

## Accept events or publish knowledge

Use [service-ingress](../packages/create-plugin/assets/starters/service-ingress/) for authenticated events and [knowledge-publisher](../packages/create-plugin/assets/starters/knowledge-publisher/) for indexed documents. Keep secrets out of logs. Test invalid payloads and retries with synthetic data. Verify publication separately from ingestion. See the [user guide](user-guide.md) for administrator setup.
