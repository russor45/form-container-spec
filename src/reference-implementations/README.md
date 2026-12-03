# Reference implementations

Canonical implementations of the [Form Container Specification](../../spec/specification.md), one per target. A target is a framework plus the component system built on it, such as `shadcn-vue`, or a framework alone.

| Target | Framework | Component system |
| --- | --- | --- |
| [`shadcn-vue`](shadcn-vue) | Vue 3 | shadcn-vue on reka-ui |
| [`shadcn`](shadcn) | React 19 | shadcn/ui on Radix |
| [`lit`](lit) | Lit 3 | None: a custom element, `<fcs-form-container>` |
| [`angular`](angular) | Angular 22 | None: a standalone component, `FcsFormContainer` |

The `lit` and `angular` targets were each built from the specification alone, without access to the other implementations. Their ambiguity logs ([`lit`](lit/AMBIGUITY-LOG.md), [`angular`](angular/AMBIGUITY-LOG.md)) led to v0.9.0. Neither has a registry item.

## Who this is for

| You are | Use a reference implementation to | Start with |
| --- | --- | --- |
| A library author building a `FormContainer`, for this or another framework | See one way to satisfy each requirement, and how to test it | The [specification](../../spec/specification.md), then the target's `CONFORMANCE.md` |
| An application developer who wants a `FormContainer` | Copy its source into your project | The target's `README.md`, then the [consumer examples](../consumers) |

The specification calls these two roles **implementation** and **consumer** (§1.2). Code here has to meet the implementation requirements. Code in [`consumers/`](../consumers) shows an application meeting the consumer requirements.

If a reference implementation differs from the specification, the specification governs.
