import {
  FormGroup,
  TextArea,
  type TextAreaProps,
  ValidatedOptions,
} from "@patternfly/react-core";
import { type FieldError, useFormContext } from "react-hook-form";

import FormFieldHelperText from "./FormFieldHelperText.js";
import type { FormGroupProps } from "./types.js";

interface TextAreaFormGroupProps extends FormGroupProps {
  textAreaProps?: TextAreaProps;
}

export default function TextAreaFormGroup({
  id,
  label,
  name,
  isRequired = false,
  isDisabled = false,
  placeholder = "",
  helpText,
  textAreaProps,
  ...props
}: TextAreaFormGroupProps) {
  const methods = useFormContext();
  const error = methods.formState.errors[name] as FieldError | undefined;
  const isTouched = methods.formState.touchedFields[name] as
    | boolean
    | undefined;
  const isSubmitted = methods.formState.isSubmitted;
  const showError = error && (isTouched || isSubmitted);

  return (
    <FormGroup label={label} isRequired={isRequired} fieldId={id} {...props}>
      <TextArea
        {...textAreaProps}
        id={id}
        placeholder={placeholder}
        isRequired={isRequired}
        isDisabled={isDisabled}
        validated={
          showError ? ValidatedOptions.error : ValidatedOptions.default
        }
        {...methods.register(name)}
      />
      <FormFieldHelperText
        helpText={helpText}
        errorMessage={showError ? error?.message : undefined}
      />
    </FormGroup>
  );
}
