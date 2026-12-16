import {
  Button,
  type ButtonProps,
  Icon,
  Popover,
  type PopoverProps,
} from "@patternfly/react-core";
import { OutlinedQuestionCircleIcon } from "@patternfly/react-icons";
import type { CSSProperties, FC } from "react";

type PopoverIconProps = PopoverProps & {
  variant?: ButtonProps["variant"];
  noVerticalAlign?: boolean;
  buttonOuiaId?: string;
  buttonStyle?: CSSProperties;
  /** Overrides the default form-label help positioning class (use in tables/toolbars). */
  buttonClassName?: string;
};

const PopoverIcon: FC<PopoverIconProps> = ({
  variant = "plain",
  noVerticalAlign = false,
  buttonOuiaId,
  buttonStyle,
  buttonClassName,
  "aria-label": ariaLabel,
  ...props
}) => (
  <Popover {...props}>
    <Button
      size="sm"
      icon={
        <Icon isInline={noVerticalAlign}>
          <OutlinedQuestionCircleIcon />
        </Icon>
      }
      variant={variant}
      aria-label={ariaLabel}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
      }}
      className={
        buttonClassName ?? "pf-v6-c-form__group-label-help pf-v6-u-p-0"
      }
      ouiaId={buttonOuiaId}
      style={buttonStyle}
    />
  </Popover>
);

export default PopoverIcon;
