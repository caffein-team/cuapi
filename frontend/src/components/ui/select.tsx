"use client";

import { Command } from "cmdk";
import { Check, ChevronDown, Search, X } from "lucide-react";
import { Popover } from "radix-ui";
import { Children, createContext, isValidElement, useContext, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

type SelectProps = {
  children: ReactNode;
  value?: string;
  defaultValue?: string;
  onValueChange?(value: string): void;
  name?: string;
  disabled?: boolean;
  required?: boolean;
  id?: string;
  "aria-label"?: string;
  className?: string;
  placeholder?: string;
  size?: "sm" | "default";
};

const Selection = createContext<{ value?: string; choose: (value: string) => void } | null>(null);

export function Select({
  id,
  "aria-label": label,
  className,
  placeholder,
  size = "default",
  children,
  name,
  disabled,
  required,
  value,
  defaultValue,
  onValueChange,
}: SelectProps) {
  const [open, setOpen] = useState(false);
  const [localValue, setLocalValue] = useState(defaultValue);
  const current = value ?? localValue;
  const selected = Children.toArray(children).find(
    (item) => isValidElement<SelectItemProps>(item) && item.props.value === current,
  );

  function choose(next: string) {
    setOpen(false);
    if (current === next) return;
    if (value === undefined) setLocalValue(next);
    onValueChange?.(next);
  }

  return (
    <Popover.Root modal open={open} onOpenChange={setOpen}>
      {name && <input type="hidden" name={name} value={current ?? ""} disabled={disabled} />}
      <Popover.Trigger
        id={id}
        role="combobox"
        aria-label={label}
        aria-required={required}
        disabled={disabled}
        data-placeholder={!selected ? "" : undefined}
        data-slot="select-trigger"
        data-size={size}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            setOpen(true);
          }
        }}
        className={cn(
          "group/select flex h-8 w-full min-w-0 max-w-full items-center justify-between gap-2 rounded-lg border border-input bg-card px-2.5 text-left text-sm text-foreground shadow-xs transition-colors outline-none select-none dark:bg-input/30",
          "enabled:hover:border-primary/40 enabled:hover:bg-muted/50 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/20 data-[state=open]:border-ring data-[state=open]:ring-3 data-[state=open]:ring-ring/15",
          "disabled:opacity-50 data-placeholder:text-muted-foreground data-[size=sm]:h-7 data-[size=sm]:rounded-md data-[size=sm]:px-2",
          className,
        )}
      >
        <span className="min-w-0 truncate">
          {isValidElement<SelectItemProps>(selected) ? selected.props.children : placeholder}
        </span>
        <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-data-[state=open]/select:rotate-180 group-data-[state=open]/select:text-primary" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          data-slot="select-content"
          aria-label={label ?? placeholder ?? "Pilih opsi"}
          align="start"
          sideOffset={5}
          collisionPadding={8}
          className={cn(
            "z-50 w-[max(15rem,var(--radix-popover-trigger-width))] max-w-(--radix-popover-content-available-width) overflow-hidden rounded-xl bg-popover text-popover-foreground shadow-lg ring-1 ring-foreground/10 outline-none",
            "origin-(--radix-popover-content-transform-origin) duration-100 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
          )}
        >
          <Selection.Provider value={{ value: current, choose }}>
            <Command
              label="Cari opsi"
              defaultValue={selected ? `option:${current}` : undefined}
              className="flex max-h-[min(20rem,var(--radix-popover-content-available-height))] flex-col"
              filter={(_, search, keywords) => {
                const text = keywords?.join(" ").toLowerCase() ?? "";
                return search
                  .trim()
                  .toLowerCase()
                  .split(/\s+/)
                  .every((word) => text.includes(word))
                  ? 1
                  : 0;
              }}
            >
              <SelectSearch />
              <Command.List label="Pilihan" className="min-h-0 overflow-y-auto overscroll-contain p-1">
                <Command.Empty role="status" className="px-3 py-5 text-center text-sm text-muted-foreground">
                  Tidak ada pilihan yang cocok.
                </Command.Empty>
                {children}
              </Command.List>
            </Command>
          </Selection.Provider>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

function SelectSearch() {
  const [search, setSearch] = useState("");
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="flex h-10 shrink-0 items-center gap-2 border-b pr-1.5 pl-3 text-muted-foreground focus-within:text-primary">
      <Search className="size-4 shrink-0" />
      <Command.Input
        ref={input}
        value={search}
        onValueChange={setSearch}
        placeholder="Cari opsi…"
        className="h-full min-w-0 flex-1 bg-transparent text-base text-foreground outline-none placeholder:text-muted-foreground md:text-sm"
      />
      {search && (
        <button
          type="button"
          aria-label="Hapus pencarian"
          onKeyDown={(event) => {
            if (event.key === "Enter") event.stopPropagation();
          }}
          className="grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
          onClick={() => {
            setSearch("");
            input.current?.focus();
          }}
        >
          <X className="size-4" />
        </button>
      )}
    </div>
  );
}

type SelectItemProps = { value: string; children: ReactNode; description?: string; disabled?: boolean };

export function SelectItem({ children, description, value, disabled }: SelectItemProps) {
  const selection = useContext(Selection);
  const checked = selection?.value === value;
  return (
    <Command.Item
      data-slot="select-item"
      value={`option:${value}`}
      keywords={[Children.toArray(children).join(""), description ?? ""]}
      disabled={disabled}
      onSelect={() => selection?.choose(value)}
      className={cn(
        "relative flex min-h-8 cursor-pointer flex-col justify-center rounded-lg py-1.5 pr-8 pl-2.5 text-sm leading-5 wrap-anywhere whitespace-normal outline-none select-none pointer-coarse:min-h-10",
        "data-[selected=true]:bg-muted data-[disabled=true]:pointer-events-none data-[disabled=true]:opacity-50",
        checked && "bg-accent font-medium text-accent-foreground data-[selected=true]:bg-accent",
      )}
    >
      <span>{children}</span>
      {description && <span className="text-xs font-normal text-muted-foreground">{description}</span>}
      {checked && <Check className="absolute right-2 size-4 text-primary" strokeWidth={2.5} />}
    </Command.Item>
  );
}
