"use client";

import { Search, Trash2, X } from "lucide-react";
import handleRelativeTime, {
	ContactTabs,
	getInitials,
	handleTime,
	handleHoursTime,
} from "@/lib/utils";
import { useContactStore } from "@/stores/contact/contact_store";
import { useGetContacts } from "@/hooks/contact/get_contacts";
import { useDeleteContact } from "@/hooks/contact/delete_contact";
import { useBulkDeleteContacts } from "@/hooks/contact/bulk_delete";
import { useUserProfile } from "@/hooks/user/profile";
import ConfirmModal from "@/components/custom/common/confirm_action_modal";
import { CustomButton } from "@/components/custom/common/customButton";
import { CustomDrawer } from "@/components/custom/common/drawer";
import CustomPagination from "../custom/common/customPagination";
import AddContactForm from "./forms/add_contact";
import Detail from "./forms/detail";
import { useState } from "react";

const ContactRowSkeleton = () => (
	<div className="flex items-center justify-between p-4 border-b last:border-b-0 animate-pulse">
		<div className="flex items-center gap-4 flex-1">
			<div className="h-10 w-10 rounded-full bg-gray-200" />
			<div className="flex flex-col gap-2">
				<div className="h-3.5 md:w-36 w-20 bg-gray-200 rounded-full" />
				<div className="h-3  md:w-24 w-15 bg-gray-200 rounded-full" />
			</div>
		</div>
		<div className="flex-1">
			<div className="h-3.5 md:w-28 w-14 bg-gray-200 rounded-full" />
		</div>
		<div className="flex-1">
			<div className="h-3.5 md:w-24 w-14 bg-gray-200 rounded-full" />
		</div>
		<div className="h-7 md:w-16 w-10  bg-gray-200 rounded-full" />
	</div>
);

export default function Body() {
	const categoryObjects = Object.values(ContactTabs);
	const categories = [...categoryObjects];
	const { setSelectedContact } = useContactStore();
	const [activeTab, setActiveTab] = useState(categories[0]);
	const [page, setPage] = useState(1);
	const [limit, setLimit] = useState(25);
	const [search, setSearch] = useState("");
	// Contacts ticked for bulk delete (this page only; cleared when the list changes)
	const [selected, setSelected] = useState<Set<string>>(new Set());
	const [confirmingDelete, setConfirmingDelete] = useState(false);
	const { data: me } = useUserProfile();
	// The backend only lets admins and sales managers bulk delete
	const canBulkDelete = me?.role === "admin" || me?.role === "sales_manager";
	const bulkDelete = useBulkDeleteContacts();
	const clearSelection = () => setSelected(new Set());

	const {
		data: contacts,
		isPending,
		isError,
	} = useGetContacts({
		temperature:
			activeTab === ContactTabs.ALL ? undefined : activeTab.toLowerCase(),
		page,
		limit,
		search,
	});
	const { mutate: deleteContact, isPending: isLoading } = useDeleteContact();
	const isFiltering = search.trim() !== "" || activeTab !== ContactTabs.ALL;

	return (
		<div className="w-full flex-col flex gap-8">
			<div className="flex max-md:flex-col max-md:gap-3 max-md:items-start items-center justify-between w-full">
				<div className="border border-[#D9E1E8] xl:w-lg md:w-sm w-full rounded-full text-[#3A2418] bg-[#F2F7FB] flex flex-row items-center gap-2 py-3 px-3">
					<Search color="#3A2418" size={20} />
					<input
						type="text"
						onChange={(e) => {
							setSearch(e.target.value);
							clearSelection();
						}}
						placeholder="Search by name,email,company..."
						className="flex-1  placeholder:text-sm h-full outline-0 focus-visible:ring-0"
					/>
				</div>
				<div className="flex flex-row items-center gap-2 py-2">
					{categories.map((tab, index) => (
						<button
							key={index}
							className={` ${
								tab === ContactTabs.ALL
									? "rounded-full px-5"
									: "rounded-full px-4"
							} flex flex-row items-center cursor-pointer xl:text-base text-sm font-normal capitalize gap-2 py-2 ${
								tab.toLowerCase() === activeTab.toLowerCase()
									? "bg-[#0091FE] text-white"
									: "bg-[#F2F7FB] text-[#334155] border border-[#D9E1E8] hover:bg-gray-200 transition-colors"
							}`}
							onClick={() => {
								setActiveTab(tab);
								clearSelection();
							}}
						>
							{tab.toLowerCase()}
						</button>
					))}
				</div>
			</div>

			<div className="w-full">
				{/* Loading state */}
				{isPending && (
					<div className="border border-[#D9E1E8] rounded-t-[12px]">
						{Array.from({ length: 6 }).map((_, i) => (
							<ContactRowSkeleton key={i} />
						))}
					</div>
				)}

				{/* Error state */}
				{!isPending && !isFiltering && contacts?.data.length === 0 && (
					<div className="flex flex-col items-center gap-4 py-20 border border-[#D9E1E8] rounded-[12px]">
						<span className="text-base font-normal text-foreground">
							No companies yet
						</span>
						<CustomDrawer
							label="Add Company"
							trigger={
								<CustomButton
									variant="default"
									className="rounded-full flex flex-row items-center gap-2 px-5 py-2.5"
								>
									<span>Add your first contact</span>
								</CustomButton>
							}
						>
							{(close) => <AddContactForm onSuccess={close} />}
						</CustomDrawer>
					</div>
				)}

				{/* Contacts list */}
				{!isPending &&
					!isError &&
					contacts &&
					contacts.data.length > 0 && (
						<div className="w-full">
							{canBulkDelete && (
								<div
									className={`flex items-center justify-between gap-3 rounded-t-[12px] border border-b-0 border-[#D9E1E8] px-5 max-md:px-2 py-2.5 ${
										selected.size ? "bg-[#F0F7FF]" : "bg-white"
									}`}
								>
									<label className="flex items-center gap-3 text-sm text-[#334155] cursor-pointer">
										<input
											type="checkbox"
											aria-label="Select all contacts on this page"
											className="h-4 w-4 accent-[#0091FE] cursor-pointer"
											checked={
												contacts.data.length > 0 &&
												contacts.data.every((c) => selected.has(c._id))
											}
											onChange={(e) =>
												setSelected(
													e.target.checked
														? new Set(contacts.data.map((c) => c._id))
														: new Set(),
												)
											}
										/>
										{selected.size
											? `${selected.size} selected`
											: "Select all on this page"}
									</label>
									{selected.size > 0 && (
										<div className="flex items-center gap-2">
											<button
												type="button"
												disabled={bulkDelete.isPending}
												onClick={clearSelection}
												className="flex items-center gap-1 rounded-full px-3 py-1.5 text-xs text-[#64748B] hover:bg-white cursor-pointer"
											>
												<X size={13} />
												Clear
											</button>
											<button
												type="button"
												onClick={() => setConfirmingDelete(true)}
												disabled={bulkDelete.isPending}
												className="flex items-center gap-1.5 rounded-full bg-[#DC2626] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#B91C1C] cursor-pointer disabled:opacity-60 disabled:cursor-wait"
											>
												<Trash2 size={13} />
												Delete selected
											</button>
										</div>
									)}
								</div>
							)}
							<div
								className={`border border-[#D9E1E8] ${canBulkDelete ? "" : "rounded-t-[12px]"}`}
							>
								{contacts.data.map((contact, index) => (
									<CustomDrawer
										key={index}
										label="Contact Details"
										trigger={
											<div
												className={`grid ${
													canBulkDelete
														? "grid-cols-[24px_2fr_1fr_1fr_1fr]"
														: "grid-cols-5"
												} lg:gap-4 gap-1 w-full py-3 max-md:py-2 px-5 max-md:px-1.5 items-center border-b border-b-[#D9E1E8] last:border-b-0 cursor-pointer ${
													selected.has(contact._id) ? "bg-[#F0F7FF]" : "bg-white"
												}`}
												onClick={() =>
													setSelectedContact(contact)
												}
											>
												{canBulkDelete && (
													// Ticking a row must not open its details drawer
													<span
														className="flex items-center"
														onClick={(e) => e.stopPropagation()}
														onPointerDown={(e) => e.stopPropagation()}
													>
														<input
															type="checkbox"
															aria-label={`Select ${contact.first_name} ${contact.last_name}`}
															className="h-4 w-4 accent-[#0091FE] cursor-pointer"
															checked={selected.has(contact._id)}
															onChange={(e) => {
																const next = new Set(selected);
																if (e.target.checked) next.add(contact._id);
																else next.delete(contact._id);
																setSelected(next);
															}}
														/>
													</span>
												)}
												<div
													className={`flex ${canBulkDelete ? "" : "col-span-2"} items-center gap-4 flex-1 min-w-0`}
												>
													<div className="bg-[#D8F3F1] h-10 w-10 max-md:h-8 px-2 max-md:w-8 rounded-full flex items-center justify-center md:text-base text-sm font-medium text-[#2F9E94]">
														{getInitials(
															[
																contact.first_name,
																contact.last_name,
															]
																.filter(Boolean)
																.join(" "),
														)}
													</div>
													<div className="flex flex-col items-start">
														<span className="md:text-sm text-xs text-start font-medium">
															{contact.first_name +
																" " +
																contact.last_name}
														</span>
														<span className="md:text-sm text-xs font-normal text-foreground">
															{contact.role_title}
														</span>
													</div>
												</div>

												<div className="flex flex-col items-start overflow-hidden">
													<span className="md:text-sm text-xs font-normal truncate text-foreground">
														{contact.company_id
															?.name ?? "------"}
													</span>
												</div>

												<div className="flex flex-col items-center flex-1">
													<span className="md:text-sm text-xs truncate font-normal text-foreground">
														{handleHoursTime(
															contact.created_at,
														)}
													</span>
												</div>

												<div className="flex flex-col items-end gap-2">
													<div
														className={`px-3 py-1 flex max-md:justify-center rounded-full md:text-sm text-xs self-auto font-medium ${
															contact.temperature.toLocaleLowerCase() ===
															ContactTabs.HOT.toLocaleLowerCase()
																? "bg-[#0091FE] text-white"
																: contact.temperature ===
																	  ContactTabs.WARM.toLocaleLowerCase()
																	? "bg-[#00B3A6] text-white"
																	: "bg-[#94A3B8] text-white"
														}`}
													>
														<span className="md:text-sm text-xs font-normal self-center ">
															{
																contact.temperature
															}
														</span>
													</div>
												</div>
											</div>
										}
									>
										{(close) => (
											<Detail
												onDelete={() =>
													deleteContact(contact._id, {
														onSuccess: () =>
															close(),
													})
												}
												isLoading={isLoading}
											/>
										)}
									</CustomDrawer>
								))}
							</div>
							<div className="border border-t-0 border-[#F3D9C4] rounded-b-[12px] px-4 py-3">
								<CustomPagination
									page={page}
									totalPages={contacts.total_pages}
									limit={limit}
									onPageChange={(p) => {
										setPage(p);
										clearSelection();
									}}
									onLimitChange={(newLimit) => {
										setLimit(newLimit);
										setPage(1);
										clearSelection();
									}}
								/>
							</div>
						</div>
					)}

				{!isPending &&
					!isError &&
					isFiltering &&
					contacts?.data.length === 0 && (
						<div className="flex flex-col items-center gap-4 py-20 border border-[#E8E8E8] rounded-[12px]">
							<span className="text-base font-normal text-foreground">
								{activeTab === ContactTabs.ALL
									? "No contacts match your search"
									: `No ${activeTab.toLowerCase()} contacts found`}
							</span>
						</div>
					)}
			</div>

			<ConfirmModal
				open={confirmingDelete}
				onOpenChange={(o) => !o && setConfirmingDelete(false)}
				icon={Trash2}
				tone="danger"
				title={`Delete ${selected.size} ${selected.size === 1 ? "contact" : "contacts"}?`}
				description="They'll be removed from your CRM for good. This can't be undone."
				confirmLabel={bulkDelete.isPending ? "Deleting…" : "Delete"}
				pending={bulkDelete.isPending}
				onConfirm={() => {
					if (bulkDelete.isPending) return;
					bulkDelete.mutate(Array.from(selected), {
						onSuccess: () => {
							clearSelection();
							setConfirmingDelete(false);
						},
					});
				}}
			/>
		</div>
	);
}
