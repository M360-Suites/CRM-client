"use client";

import { useState } from "react";
import {
	Dialog,
	DialogClose,
	DialogContent,
	DialogDescription,
	DialogTitle,
} from "@/components/ui/dialog";

const MAX_LENGTH = 200;

export default function RenameModal({
	open,
	onOpenChange,
	name,
	onRename,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	name: string;
	onRename: (name: string) => void;
}) {
	const [value, setValue] = useState(name);
	const trimmed = value.trim();
	const canSave = trimmed.length > 0 && trimmed !== name;

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="sm:max-w-[440px] p-6 gap-0 rounded-xl">
				<DialogTitle className="text-lg font-semibold text-[#0F172A]">
					Rename automation
				</DialogTitle>
				<DialogDescription className="mt-1 text-xs text-[#64748B]">
					Only your team sees this name. Contacts never do.
				</DialogDescription>

				<form
					className="mt-5 flex flex-col gap-5"
					onSubmit={(e) => {
						e.preventDefault();
						if (canSave) onRename(trimmed);
					}}
				>
					<label className="flex flex-col gap-1.5">
						<span className="text-sm font-medium text-[#334155]">Name</span>
						<input
							autoFocus
							onFocus={(e) => e.currentTarget.select()}
							value={value}
							maxLength={MAX_LENGTH}
							onChange={(e) => setValue(e.target.value)}
							className="h-10 rounded-lg border border-[#D9E1E8] bg-[#F2F7FB] px-3 text-sm text-[#0F172A] outline-none focus:border-[#0091FE] focus:bg-white"
						/>
					</label>

					<div className="flex justify-end gap-2">
						<DialogClose
							type="button"
							className="h-9 rounded-full border border-[#D9E1E8] px-5 text-sm text-[#334155] hover:bg-gray-50 cursor-pointer"
						>
							Cancel
						</DialogClose>
						<button
							type="submit"
							disabled={!canSave}
							className="h-9 rounded-full bg-[#0091FE] px-5 text-sm font-medium text-white hover:bg-[#0082E6] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
						>
							Save
						</button>
					</div>
				</form>
			</DialogContent>
		</Dialog>
	);
}
