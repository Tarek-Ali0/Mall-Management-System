export function getTicketSettlementState(ticket, invoices = [], expenses = []) {
  const ticketId = ticket?.id;
  if (!ticketId) {
    return {
      isSettledAndIssued: false,
      hasPartialPayment: false,
      shouldHideFromNewExpense: false,
      linkedInvoices: [],
      linkedExpenses: [],
      paidAmount: 0,
      remainingAmount: 0,
    };
  }

  const linkedInvoices = (invoices || []).filter((inv) => {
    const invId = String(inv?.id || "");
    const invType = String(inv?.type || "");
    return invId.includes(ticketId) || invType.includes(ticketId);
  });

  const linkedExpenses = (expenses || []).filter(
    (exp) => String(exp?.ticketId || "") === String(ticketId)
  );

  const hasIssuedExpenseVoucher =
    linkedExpenses.length > 0 || Boolean(ticket?.expenseVoucherIssued);

  const paidAmount = linkedInvoices
    .filter((inv) => inv.status === "مدفوع")
    .reduce((sum, inv) => sum + (Number(inv.amount) || 0), 0);

  const totalInvoicedAmount = linkedInvoices.reduce(
    (sum, inv) => sum + (Number(inv.amount) || 0),
    0
  );

  const targetFee =
    Number(ticket?.serviceFee) > 0
      ? Number(ticket.serviceFee)
      : totalInvoicedAmount;

  const hasPartialPayment =
    paidAmount > 0 && (targetFee <= 0 || paidAmount < targetFee);

  const isFullySettled =
    targetFee > 0 ? paidAmount >= targetFee : linkedInvoices.length > 0 && paidAmount === totalInvoicedAmount;

  const isSettledAndIssued = hasIssuedExpenseVoucher && isFullySettled;
  const shouldHideFromNewExpense = isSettledAndIssued && !hasPartialPayment;

  return {
    isSettledAndIssued,
    hasPartialPayment,
    shouldHideFromNewExpense,
    linkedInvoices,
    linkedExpenses,
    paidAmount,
    remainingAmount: Math.max(0, targetFee - paidAmount),
  };
}

export function getAvailableTicketsForExpense(
  tickets = [],
  invoices = [],
  expenses = [],
  editingTicketId = ""
) {
  return (tickets || []).filter((ticket) => {
    if (editingTicketId && ticket.id === editingTicketId) return true;
    const state = getTicketSettlementState(ticket, invoices, expenses);
    return !state.shouldHideFromNewExpense;
  });
}
