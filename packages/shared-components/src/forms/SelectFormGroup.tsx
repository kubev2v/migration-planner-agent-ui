import {
  FormGroup,
  FormSelect,
  FormSelectOption,
} from "@patternfly/react-core";
import { Controller, useFormContext } from "react-hook-form";

import FormFieldHelperText from "./FormFieldHelperText.js";
import type { FormGroupProps } from "./types.js";

export default function SelectFormGroup({
  id,
  label,
  name,
  isRequired = false,
  options,
  onValueChange,
  helpText,
  isDisabled = false,
  ...props
}: {
  options: {
    label: string;
    value: string;
  }[];
  onValueChange?: (value: string) => void;
} & FormGroupProps) {
  const methods = useFormContext();
  const { error, isTouched } = methods.getFieldState(name, methods.formState);
  const isSubmitted = methods.formState.isSubmitted;
  const showError = error && (isTouched || isSubmitted);

  return (
    <FormGroup label={label} isRequired={isRequired} fieldId={id} {...props}>
      <Controller
        name={name}
        control={methods.control}
        render={({ field }) => (
          <FormSelect
            id={id}
            isDisabled={isDisabled}
            {...field}
            onChange={(_event, value) => {
              field.onChange(value);
              onValueChange?.(value);
            }}
          >
            {options.map((option) => (
              <FormSelectOption
                key={
                  option.value === ""
                    ? `${id}-placeholder`
                    : `${id}-${option.value}`
                }
                value={option.value}
                label={option.label}
                isPlaceholder={option.value === ""}
              />
            ))}
          </FormSelect>
        )}
      />
      <FormFieldHelperText
        helpText={helpText}
        errorMessage={showError ? error?.message : undefined}
      />
    </FormGroup>
  );
}
