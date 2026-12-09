"use client";

import * as SelectPrimitive from "@radix-ui/react-select";
import { Check, ChevronDown, ChevronUp } from "lucide-react";
import { useCallback, useState } from "react";

type SelectProps<Value extends string> = {
  id: string;
  value: Value;
  onValueChange: (value: Value) => void;
  options: readonly (readonly [value: Value, label: string])[];
};

export function Select<Value extends string>({ id, value, onValueChange, options }: SelectProps<Value>) {
  const [container, setContainer] = useState<HTMLElement | null>(null);
  const attachTrigger = useCallback((element: HTMLButtonElement | null) => {
    setContainer(element?.closest<HTMLElement>(".export-panel, .studio") ?? null);
  }, []);

  return (
    <SelectPrimitive.Root value={value} onValueChange={(nextValue) => onValueChange(nextValue as Value)}>
      <SelectPrimitive.Trigger ref={attachTrigger} id={id} data-slot="select-trigger" className="field select-trigger">
        <SelectPrimitive.Value />
        <SelectPrimitive.Icon asChild><ChevronDown size={14} aria-hidden /></SelectPrimitive.Icon>
      </SelectPrimitive.Trigger>
      <SelectPrimitive.Portal container={container}>
        <SelectPrimitive.Content className="select-content" data-slot="select-content" position="popper" align="start" sideOffset={4} collisionPadding={8}>
          <SelectPrimitive.ScrollUpButton className="select-scroll"><ChevronUp size={14} aria-hidden /></SelectPrimitive.ScrollUpButton>
          <SelectPrimitive.Viewport>
            <SelectPrimitive.Group>
              {options.map(([optionValue, label]) => (
                <SelectPrimitive.Item key={optionValue} value={optionValue} data-slot="select-item" className="select-item">
                  <SelectPrimitive.ItemText>{label}</SelectPrimitive.ItemText>
                  <SelectPrimitive.ItemIndicator><Check size={14} aria-hidden /></SelectPrimitive.ItemIndicator>
                </SelectPrimitive.Item>
              ))}
            </SelectPrimitive.Group>
          </SelectPrimitive.Viewport>
          <SelectPrimitive.ScrollDownButton className="select-scroll"><ChevronDown size={14} aria-hidden /></SelectPrimitive.ScrollDownButton>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    </SelectPrimitive.Root>
  );
}
