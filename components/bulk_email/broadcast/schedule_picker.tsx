"use client";

import { useState } from "react";
import { format, isSameDay, nextMonday, startOfDay } from "date-fns";
import { CalendarClock, ChevronDown } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { CustomSelect } from "@/components/custom/common/customSelect";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";

// Compact "send at" picker for the send panel. Works in the local
// "YYYY-MM-DDTHH:mm" format the editor already stores.

const pad = (n: number) => String(n).padStart(2, "0");
const toLocal = (d: Date) =>
	`${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;

const at = (day: Date, h: number, m = 0) => {
	const d = new Date(day);
	d.setHours(h, m, 0, 0);
	return d;
};

// Every 15 minutes, shown as 12-hour times
const TIMES = Array.from({ length: 96 }, (_, i) => ({
	h: Math.floor(i / 4),
	m: (i % 4) * 15,
}));

const presets = () => {
	const now = new Date();
	const inAnHour = new Date(now.getTime() + 60 * 60 * 1000);
	inAnHour.setMinutes(Math.ceil(inAnHour.getMinutes() / 15) * 15, 0, 0);
	const tomorrow = new Date(now);
	tomorrow.setDate(now.getDate() + 1);
	return [
		{ label: "In 1 hour", date: inAnHour },
		{ label: "Tomorrow, 9 AM", date: at(tomorrow, 9) },
		{ label: "Monday, 9 AM", date: at(nextMonday(now), 9) },
	];
};

export default function SchedulePicker({
	value,
	onChange,
}: {
	value: string;
	onChange: (value: string) => void;
}) {
	const [open, setOpen] = useState(false);
	const parsed = value ? new Date(value) : null;
	const current = parsed && !Number.isNaN(parsed.getTime()) ? parsed : null;
	const now = new Date();
	const past = !!current && current <= now;
	const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;

	const pick = (d: Date) => onChange(toLocal(d));
	const day = current ?? at(now, 9);

	return (
		<div className="flex flex-col gap-1.5">
			<Popover open={open} onOpenChange={setOpen}>
				<PopoverTrigger asChild>
					<button
						type="button"
						className={`flex h-10 w-full items-center gap-2.5 rounded-lg border bg-white px-3 text-left text-sm cursor-pointer hover:border-[#0091FE] ${
							past ? "border-[#FCA5A5]" : open ? "border-[#0091FE]" : "border-[#E2E8F0]"
						}`}
					>
						<CalendarClock size={16} color="#0091FE" className="shrink-0" />
						<span className={`flex-1 truncate ${current ? "text-[#0F172A]" : "text-[#94A3B8]"}`}>
							{current
								? format(current, "EEE, MMM d · h:mm a")
								: "Pick a date and time"}
						</span>
						<ChevronDown size={16} color="#94A3B8" />
					</button>
				</PopoverTrigger>
				<PopoverContent align="end" className="w-[320px] p-0 gap-0">
					<div className="flex flex-wrap gap-1.5 border-b border-[#F1F5F9] p-3">
						{presets().map((p) => (
							<button
								key={p.label}
								type="button"
								onClick={() => {
									pick(p.date);
									setOpen(false);
								}}
								className="rounded-full border border-[#D9E1E8] px-2.5 py-1 text-xs text-[#334155] hover:border-[#0091FE] hover:bg-[#F0F7FF] hover:text-[#0076D6] cursor-pointer"
							>
								{p.label}
							</button>
						))}
					</div>
					<Calendar
						mode="single"
						selected={current ?? undefined}
						onSelect={(d) => d && pick(at(d, day.getHours(), day.getMinutes()))}
						disabled={{ before: startOfDay(now) }}
						className="mx-auto"
					/>
					<div className="flex items-center gap-2 border-t border-[#F1F5F9] p-3">
						<span className="text-xs text-[#64748B]">Time</span>
						<CustomSelect
							size="sm"
							className="flex-1"
							placeholder="Time"
							value={`${day.getHours()}:${day.getMinutes() - (day.getMinutes() % 15)}`}
							onChange={(v) => {
								const [h, m] = v.split(":").map(Number);
								pick(at(day, h, m));
							}}
							selectable={TIMES.filter(
								({ h, m }) => !isSameDay(day, now) || at(day, h, m) > now,
							).map(({ h, m }) => ({
								value: `${h}:${m}`,
								name: format(at(day, h, m), "h:mm a"),
							}))}
						/>
						<button
							type="button"
							onClick={() => setOpen(false)}
							className="h-8 rounded-full bg-[#0091FE] px-4 text-xs font-medium text-white hover:bg-[#0082E6] cursor-pointer"
						>
							Done
						</button>
					</div>
				</PopoverContent>
			</Popover>
			<span className={`text-[11px] ${past ? "text-[#DC2626]" : "text-[#64748B]"}`}>
				{past ? "That time has passed. Pick a time in the future." : `Sends in your time zone (${zone})`}
			</span>
		</div>
	);
}
