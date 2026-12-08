## Compliance Checklist
- ✅ Implements all required props & defaults.  
- ✅ All positions map to correct ARIA pattern.  
- ✅ Slots follow contract (roles, content, behavior).  
- ✅ Lifecycle events fire in correct order.  
- ✅ State exposure matches spec.  
- ✅ Accessibility tests pass.  
- ✅ Responsive changes preserve behavior.

**Optional: custom form values (§6).** An implementation that supports them checks all of these; one that does not says so in its documentation.
- ✅ Provides `getValues`, `valuesEqual` and `notifyValueChange()`, all three.
- ✅ `getValues` supplies the submit `data`, the dirty baseline (stored as a copy) and every comparison.
- ✅ `valuesEqual` replaces the default comparison.
- ✅ Errors thrown by `getValues` or `valuesEqual` are handled as §6 and §8 describe.

For the requirement-by-requirement list, with the tests that check each one, see the [conformance coverage table](../../src/conformance/COVERAGE.md).
