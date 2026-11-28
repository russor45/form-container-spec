# UiStepper

Concise technical reference for the ShadCN Stepper component and its subcomponents.

## Props

| Name  | Type             | Default | Description                          |
| ----- | ---------------- | ------- | ------------------------------------ |
| class | string           | —       | Tailwind override for root element   |
| ...   | StepperRootProps | —       | All props from `reka-ui` StepperRoot |

## Subcomponents

- **UiStepperItem**: Represents a single step in the stepper.
- **UiStepperTrigger**: Button to activate/select a step.
- **UiStepperIndicator**: Visual indicator for step state (active, completed, disabled).
- **UiStepperTitle**: Title text for the step.
- **UiStepperDescription**: Description or body text for the step.
- **UiStepperSeparator**: Separator between steps.

## Events

| Name | Payload          | Description                           |
| ---- | ---------------- | ------------------------------------- |
| ...  | StepperRootEmits | All events from `reka-ui` StepperRoot |

## Usage Example

```vue
<template>
  <UiStepper>
    <UiStepperItem>
      <UiStepperTrigger>
        <UiStepperIndicator>1</UiStepperIndicator>
        <UiStepperTitle>Step One</UiStepperTitle>
        <UiStepperDescription>First step description.</UiStepperDescription>
      </UiStepperTrigger>
    </UiStepperItem>
    <UiStepperSeparator />
    <UiStepperItem>
      <UiStepperTrigger>
        <UiStepperIndicator>2</UiStepperIndicator>
        <UiStepperTitle>Step Two</UiStepperTitle>
        <UiStepperDescription>Second step description.</UiStepperDescription>
      </UiStepperTrigger>
    </UiStepperItem>
  </UiStepper>
</template>
```
