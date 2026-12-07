import {
  FormGroup,
  TextInput,
  type TextInputProps,
  ValidatedOptions,
} from "@patternfly/react-core";
import type { FocusEvent } from "react";
import { useFormContext } from "react-hook-form";

import FormFieldHelperText from "./FormFieldHelperText.js";
import type { FormGroupProps } from "./types.js";

interface NumberInputFormGroupProps extends FormGroupProps {
  min?: TextInputProps["min"];
  max?: TextInputProps["max"];
  onBlur?: (event: FocusEvent<HTMLInputElement>) => void;
  isDisabled?: boolean;
  valueAsNumber?: boolean;
}

export default function NumberInputFormGroup({
  id,
  label,
  name,
  isRequired = false,
  placeholder = "",
  min,
  max,
  onBlur,
  isDisabled = false,
  valueAsNumber = false,
  helpText,
  ...props
}: NumberInputFormGroupProps) {
  const methods = useFormContext();
  const formState = methods.formState;
  const { error, isTouched } = methods.getFieldState(name, formState);
  const isSubmitted = formState.isSubmitted;
  const registration = methods.register(name, { valueAsNumber });
  const showError = error && (isTouched || isSubmitted);

  return (
    <FormGroup label={label} isRequired={isRequired} fieldId={id} {...props}>
      <TextInput
        id={id}
        placeholder={placeholder}
        isRequired={isRequired}
        validated={
          showError ? ValidatedOptions.error : ValidatedOptions.default
        }
        type="number"
        min={min}
        max={max}
        isDisabled={isDisabled}
        {...registration}
        onBlur={(e: FocusEvent<HTMLInputElement>) => {
          void registration.onBlur(e);
          onBlur?.(e);
        }}
      />
      <FormFieldHelperText
        helpText={helpText}
        errorMessage={showError ? error?.message : undefined}
      />
    </FormGroup>
  );
}
