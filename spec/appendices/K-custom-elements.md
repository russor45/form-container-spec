## Appendix K: Implementing FCS as a Custom Element

*This appendix is informative. The specification governs where this appendix differs.*

The specification applies to custom elements as it does to any web UI framework. The platform differs from a component framework in a few places, described below.

### Slots and the node tree

- "Slot" in §11 means a content extension point. It does not have to be an HTML `<slot>` element.
- Native `<slot>` elements and shadow DOM do not satisfy the slot rules. A slot cannot receive data (§11), a provided slot that renders nothing cannot be told apart from an absent one (§8.1), and light-DOM controls assigned to a slot are not descendants of a `<form>` inside the shadow tree, so they join neither its `FormData` nor its events (§6, §8).
- Render functions supplied as properties, rendered into light DOM, satisfy these rules.
- `aria-labelledby`, the `form` attribute, and id lookups resolve within one node tree. Keep the form, the regions, and the content in the document tree, and make `formId` and `titleId` unique across the document. If the container is used inside another component's shadow root, ids resolve only in that root.

### Properties and attributes

- Do not reuse the global `title` attribute for the container's title (§4). It shows a tooltip over the element and its descendants. Use another name, such as `formTitle`.
- A boolean attribute can only turn a `false` default on. Properties whose default is `true`, such as `closeOnSuccess`, need a string-valued attribute or a property only.
- `formKey` (§4) is a property, so that it keeps numbers. An element can also accept a string-valued `form-key` attribute. Handle a change with the other changes of the same render batch, so that setting `open` and `formKey` together is one opening.
- A callback whose presence turns behaviour on, such as `onDirtyInactivity` (§8, Dirty Inactivity), is a property. An element cannot tell whether an event has listeners, so an event cannot turn the behaviour on. An implementation that also dispatches an event for it dispatches the event only while the property is set.
- `getValues` and `valuesEqual` (§6, Custom Form Values) are properties only. They are functions, which an attribute cannot hold. `notifyValueChange()` is a method of the element.

### The `open` property

The changes to `open` that the element sees are the events of §8. An implementation MAY merge changes made within one render batch, as a framework that batches updates does.

### Rendering and the success recapture

The consumer's rendering system may differ from the element's, so the element cannot know when the consumer's pending renders are applied. It can defer the recapture until its own render, and the updates of custom elements in the content, are applied (§8, Dirty Tracking). Consumers whose renders are slower apply their values before the submission settles.

### Mounting

- *Mount* is the first connection to a document. *Unmount* is a disconnection that is not followed by a reconnection in the same task. Moving an element disconnects and reconnects it; that is not an unmount. Moving a modal `<dialog>` removes it from the top layer, so modality has to be restored.
- An element written in markup mounts when it is parsed or upgraded, which can be before a script has assigned its content or callbacks. If it is `open` at mount, the baseline is taken from the content present then. Assign content and callbacks before setting `open`, or call `resetDirtyBaseline()` afterwards.

### Form-associated custom controls

A custom control joins the submit data only if it is form-associated and calls `setFormValue`. That call dispatches no event, so the control also needs to dispatch a composed `input` event when its value changes (§8, Dirty Tracking).

### Dialogs and platform close requests

- A native `<dialog>` opened with `showModal()` makes the page inert, but lets sequential focus navigation leave the document. The specification requires Tab and Shift+Tab to wrap within the container (§10), so the element handles those keys at the first and last focusable elements.
- The platform has close requests without a key event, such as a back gesture. Where supported, `closedby="none"` stops them from closing the dialog. A dialog closed by the platform while the container is open is reopened, because the container does not change its own visibility (§8, Control Model).
