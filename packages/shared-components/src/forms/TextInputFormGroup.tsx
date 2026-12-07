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

interface TextInputFormGroupProps extends FormGroupProps {
  type?: TextInputProps["type"];
  onBlur?: (event: FocusEvent<HTMLInputElement>) => void;
  isDisabled?: boolean;
}

export default function TextInputFormGroup({
  id,
  label,
  name,
  isRequired = false,
  placeholder = "",
  type = "text",
  onBlur,
  isDisabled = false,
  helpText,
  ...props
}: TextInputFormGroupProps) {
  const methods = useFormContext();
  const { error, isTouched } = methods.getFieldState(name, methods.formState);
  const isSubmitted = methods.formState.isSubmitted;
  const registration = methods.register(name);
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
        type={type}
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
