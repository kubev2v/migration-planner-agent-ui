import { FormFieldHelperText } from "@openshift-migration-advisor/shared-components";
import {
  FormGroup,
  MenuToggle,
  type MenuToggleElement,
  Select,
  SelectList,
  SelectOption,
} from "@patternfly/react-core";
import type React from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Controller, useFormContext } from "react-hook-form";

interface GuestOsRuleConditionSelectProps {
  id: string;
  label: string;
  name: string;
  isRequired?: boolean;
  options: { value: string; label: string }[];
  helpText?: string;
}

const PLACEHOLDER_LABEL = "Select guest operating system";

export const GuestOsRuleConditionSelect: React.FC<
  GuestOsRuleConditionSelectProps
> = ({ id, label, name, isRequired = false, options, helpText }) => {
  const methods = useFormContext();
  const [isOpen, setIsOpen] = useState(false);
  const isOpenRef = useRef(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const { error, isTouched } = methods.getFieldState(name, methods.formState);
  const isSubmitted = methods.formState.isSubmitted;
  const showError = error && (isTouched || isSubmitted);

  useEffect(() => {
    isOpenRef.current = isOpen;
  }, [isOpen]);

  const selectableOptions = useMemo(
    () => options.filter((option) => option.value !== ""),
    [options],
  );

  const commitBlurIfFocusLeft = (onBlur: () => void) => {
    requestAnimationFrame(() => {
      if (isOpenRef.current) {
        return;
      }
      const root = rootRef.current;
      if (root?.contains(document.activeElement)) {
        return;
      }
      onBlur();
    });
  };

  return (
    <FormGroup label={label} isRequired={isRequired} fieldId={id}>
      <Controller
        name={name}
        control={methods.control}
        render={({ field }) => {
          const selectedLabel =
            options.find((option) => option.value === field.value)?.label ??
            (field.value?.trim() ? field.value : PLACEHOLDER_LABEL);

          return (
            <div ref={rootRef}>
              <Select
                isOpen={isOpen}
                selected={field.value}
                onOpenChange={(open) => {
                  setIsOpen(open);
                  if (!open) {
                    commitBlurIfFocusLeft(field.onBlur);
                  }
                }}
                isScrollable
                maxMenuHeight="18.75rem"
                popperProps={{ enableFlip: true }}
                onSelect={(_event, value) => {
                  field.onChange(typeof value === "string" ? value : "");
                  setIsOpen(false);
                  field.onBlur();
                }}
                toggle={(toggleRef: React.Ref<MenuToggleElement>) => (
                  <MenuToggle
                    ref={toggleRef}
                    id={id}
                    aria-label={label}
                    onClick={() => setIsOpen((open) => !open)}
                    onBlur={() => commitBlurIfFocusLeft(field.onBlur)}
                    isExpanded={isOpen}
                    isFullWidth
                  >
                    {selectedLabel}
                  </MenuToggle>
                )}
              >
                <SelectList>
                  {selectableOptions.map((option) => (
                    <SelectOption key={option.value} value={option.value}>
                      {option.label}
                    </SelectOption>
                  ))}
                </SelectList>
              </Select>
            </div>
          );
        }}
      />
      <FormFieldHelperText
        helpText={helpText}
        errorMessage={showError ? error?.message : undefined}
      />
    </FormGroup>
  );
};

GuestOsRuleConditionSelect.displayName = "GuestOsRuleConditionSelect";
