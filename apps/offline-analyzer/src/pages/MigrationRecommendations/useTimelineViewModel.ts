import type { DatePickerProps } from "@patternfly/react-core";
import { useState } from "react";
import { useGetVMsQuery } from "../../store/api/vmsEndpoints";

export interface TimelineViewModel {
  vmCount: number;
  isLoading: boolean;
  isError: boolean;
  startDate: Date;
  startDateValue: string;
  datePickerDateFormat: NonNullable<DatePickerProps["dateFormat"]>;
  datePickerDateParse: NonNullable<DatePickerProps["dateParse"]>;
  onStartDateChange: NonNullable<DatePickerProps["onChange"]>;
}

const getFirstDayOfNextMonth = (): Date => {
  const today = new Date();
  return new Date(today.getFullYear(), today.getMonth() + 1, 1);
};

const formatMonthYear = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");

  return `${year}-${month}`;
};

const parseMonthYear = (value: string): Date => {
  const match = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(value);
  if (!match) {
    return new Date(Number.NaN);
  }

  const date = new Date(0);
  date.setFullYear(Number(match[1]), Number(match[2]) - 1, 1);
  date.setHours(0, 0, 0, 0);
  return date;
};

export function useTimelineViewModel(
  filterExpression: string | undefined,
): TimelineViewModel {
  const [startDate, setStartDate] = useState(getFirstDayOfNextMonth);
  const { data, isLoading, isError } = useGetVMsQuery({
    byExpression: filterExpression,
    page: 1,
    pageSize: 1,
  });

  const onStartDateChange: NonNullable<DatePickerProps["onChange"]> = (
    _event,
    _value,
    date,
  ) => {
    if (date) {
      setStartDate(new Date(date.getFullYear(), date.getMonth(), 1));
    }
  };

  return {
    vmCount: data?.total ?? 0,
    isLoading,
    isError,
    startDate,
    startDateValue: formatMonthYear(startDate),
    datePickerDateFormat: formatMonthYear,
    datePickerDateParse: parseMonthYear,
    onStartDateChange,
  };
}
