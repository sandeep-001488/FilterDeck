import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { Search, Filter, X } from "lucide-react";
import "./App.css";

// Generate 1 million customer records
const generateCustomers = (count) => {
  const customers = [];
  const names = [
    "Arjun",
    "Priya",
    "Rahul",
    "Sneha",
    "Vikram",
    "Anjali",
    "Rohan",
    "Kavya",
    "Amit",
    "Neha",
  ];
  const surnames = [
    "Kumar",
    "Sharma",
    "Singh",
    "Patel",
    "Gupta",
    "Reddy",
    "Mishra",
    "Joshi",
    "Mehta",
    "Verma",
  ];
  const addedByNames = [
    "Kartikey Mishra",
    "Rajesh Kumar",
    "Priya Sharma",
    "Amit Singh",
    "Neha Gupta",
  ];

  for (let i = 1; i <= count; i++) {
    const firstName = names[Math.floor(Math.random() * names.length)];
    const lastName = surnames[Math.floor(Math.random() * surnames.length)];
    const fullName = `${firstName} ${lastName}`;

    const phone = `+91${Math.floor(6000000000 + Math.random() * 4000000000)}`;
    const email = `customer${i}@gmail.com`;
    const score = Math.floor(Math.random() * 101);

    const daysAgo = Math.floor(Math.random() * 30);
    const lastMessageAt = new Date();
    lastMessageAt.setDate(lastMessageAt.getDate() - daysAgo);
    lastMessageAt.setHours(Math.floor(Math.random() * 24));
    lastMessageAt.setMinutes(Math.floor(Math.random() * 60));

    const avatar = `https://i.pravatar.cc/150?img=${(i % 70) + 1}`;
    const addedBy =
      addedByNames[Math.floor(Math.random() * addedByNames.length)];

    customers.push({
      id: i,
      name: fullName,
      phone,
      email,
      score,
      lastMessageAt,
      addedBy,
      avatar,
    });
  }

  return customers;
};

function App() {
  // State management
  const [allCustomers] = useState(() => generateCustomers(1000000));
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [sortField, setSortField] = useState("name");
  const [sortDirection, setSortDirection] = useState("asc");
  const [showFilters, setShowFilters] = useState(false);
  const [visibleRange, setVisibleRange] = useState({ start: 0, end: 100 });
  const [selectedRows, setSelectedRows] = useState(new Set());
  const [selectAll, setSelectAll] = useState(false);

  // Active filters
  const [activeFilters, setActiveFilters] = useState({
    scoreRange: null,
    dateRange: null,
    addedBy: null,
  });

  const scrollContainerRef = useRef(null);
  const searchTimeoutRef = useRef(null);

  // Debounce search input (250ms)
  useEffect(() => {
    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    searchTimeoutRef.current = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 250);

    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, [searchQuery]);

  // Filter customers based on search query and active filters
  const filteredCustomers = useMemo(() => {
    let filtered = allCustomers;

    // Apply search filter
    if (debouncedSearch.trim()) {
      const query = debouncedSearch.toLowerCase();
      filtered = filtered.filter(
        (customer) =>
          customer.name.toLowerCase().includes(query) ||
          customer.email.toLowerCase().includes(query) ||
          customer.phone.includes(query)
      );
    }

    // Apply score range filter
    if (activeFilters.scoreRange === "low") {
      filtered = filtered.filter((c) => c.score < 40);
    } else if (activeFilters.scoreRange === "medium") {
      filtered = filtered.filter((c) => c.score >= 40 && c.score < 70);
    } else if (activeFilters.scoreRange === "high") {
      filtered = filtered.filter((c) => c.score >= 70);
    }

    // Apply date range filter
    if (activeFilters.dateRange) {
      const now = new Date();
      filtered = filtered.filter((c) => {
        const daysDiff = Math.floor(
          (now - c.lastMessageAt) / (1000 * 60 * 60 * 24)
        );
        if (activeFilters.dateRange === "recent") return daysDiff <= 3;
        if (activeFilters.dateRange === "week") return daysDiff <= 7;
        if (activeFilters.dateRange === "month") return daysDiff <= 30;
        return true;
      });
    }

    // Apply added by filter
    if (activeFilters.addedBy) {
      filtered = filtered.filter((c) => c.addedBy === activeFilters.addedBy);
    }

    return filtered;
  }, [allCustomers, debouncedSearch, activeFilters]);

  // Sort customers
  const sortedCustomers = useMemo(() => {
    const sorted = [...filteredCustomers];

    sorted.sort((a, b) => {
      let aValue = a[sortField];
      let bValue = b[sortField];

      if (sortField === "lastMessageAt") {
        aValue = aValue.getTime();
        bValue = bValue.getTime();
      }

      if (typeof aValue === "string") {
        aValue = aValue.toLowerCase();
        bValue = bValue.toLowerCase();
      }

      if (aValue < bValue) return sortDirection === "asc" ? -1 : 1;
      if (aValue > bValue) return sortDirection === "asc" ? 1 : -1;
      return 0;
    });

    return sorted;
  }, [filteredCustomers, sortField, sortDirection]);

  // Handle column header click for sorting
  const handleSort = (field) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  // Handle filter selection
  const handleFilterChange = (filterType, value) => {
    setActiveFilters((prev) => ({
      ...prev,
      [filterType]: prev[filterType] === value ? null : value,
    }));
    setShowFilters(false);
  };

  // Clear all filters
  const clearAllFilters = () => {
    setActiveFilters({
      scoreRange: null,
      dateRange: null,
      addedBy: null,
    });
  };

  // Handle select all checkbox
  const handleSelectAll = () => {
    if (selectAll) {
      setSelectedRows(new Set());
    } else {
      const allIds = new Set(sortedCustomers.map((c) => c.id));
      setSelectedRows(allIds);
    }
    setSelectAll(!selectAll);
  };

  // Handle individual row selection
  const handleRowSelect = (id) => {
    const newSelected = new Set(selectedRows);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedRows(newSelected);
    setSelectAll(newSelected.size === sortedCustomers.length);
  };

  // Virtual scrolling
  const handleScroll = useCallback(() => {
    if (!scrollContainerRef.current) return;

    const { scrollTop, clientHeight } = scrollContainerRef.current;
    const rowHeight = 60;
    const buffer = 20;

    const startIndex = Math.max(0, Math.floor(scrollTop / rowHeight) - buffer);
    const endIndex = Math.min(
      sortedCustomers.length,
      Math.ceil((scrollTop + clientHeight) / rowHeight) + buffer
    );

    setVisibleRange({ start: startIndex, end: endIndex });
  }, [sortedCustomers.length]);

  useEffect(() => {
    handleScroll();
    const container = scrollContainerRef.current;
    if (container) {
      container.addEventListener("scroll", handleScroll);
      return () => container.removeEventListener("scroll", handleScroll);
    }
  }, [handleScroll]);

  const visibleCustomers = useMemo(() => {
    return sortedCustomers.slice(visibleRange.start, visibleRange.end);
  }, [sortedCustomers, visibleRange]);

  const formatDate = (date) => {
    return date.toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  };

  const totalHeight = sortedCustomers.length * 60;
  const offsetY = visibleRange.start * 60;

  // Get active filter count
  const activeFilterCount = Object.values(activeFilters).filter(
    (v) => v !== null
  ).length;

  // Get unique addedBy names
  const addedByOptions = useMemo(() => {
    return [...new Set(allCustomers.map((c) => c.addedBy))];
  }, [allCustomers]);

  return (
    <div className="app-container">
      {/* Header */}
      <header className="app-header">
        <div className="header-content">
          <h1 className="app-title">DoubleTick</h1>
        </div>
      </header>

      {/* Customer count */}
      <div className="customer-count">
        <span className="count-label">All Customers</span>
        <span className="count-badge">{sortedCustomers.length}</span>
        {selectedRows.size > 0 && (
          <span className="selected-badge">{selectedRows.size} selected</span>
        )}
      </div>

      {/* Search and Filter Bar */}
      <div className="toolbar">
        <div className="search-container">
          <Search className="search-icon" size={18} />
          <input
            type="text"
            placeholder="Search Customers"
            className="search-input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        <div className="filter-container">
          <button
            className="filter-button"
            onClick={() => setShowFilters(!showFilters)}
          >
            <Filter size={16} />
            <span>Add Filters</span>
            {activeFilterCount > 0 && (
              <span className="filter-count">{activeFilterCount}</span>
            )}
          </button>

          {showFilters && (
            <div className="filter-dropdown">
              <div className="filter-section">
                <div className="filter-section-title">Score Range</div>
                <div
                  className={`filter-option ${
                    activeFilters.scoreRange === "low"
                      ? "filter-option-active"
                      : ""
                  }`}
                  onClick={() => handleFilterChange("scoreRange", "low")}
                >
                  Low Score (0-39)
                </div>
                <div
                  className={`filter-option ${
                    activeFilters.scoreRange === "medium"
                      ? "filter-option-active"
                      : ""
                  }`}
                  onClick={() => handleFilterChange("scoreRange", "medium")}
                >
                  Medium Score (40-69)
                </div>
                <div
                  className={`filter-option ${
                    activeFilters.scoreRange === "high"
                      ? "filter-option-active"
                      : ""
                  }`}
                  onClick={() => handleFilterChange("scoreRange", "high")}
                >
                  High Score (70-100)
                </div>
              </div>

              <div className="filter-section">
                <div className="filter-section-title">Last Message</div>
                <div
                  className={`filter-option ${
                    activeFilters.dateRange === "recent"
                      ? "filter-option-active"
                      : ""
                  }`}
                  onClick={() => handleFilterChange("dateRange", "recent")}
                >
                  Last 3 days
                </div>
                <div
                  className={`filter-option ${
                    activeFilters.dateRange === "week"
                      ? "filter-option-active"
                      : ""
                  }`}
                  onClick={() => handleFilterChange("dateRange", "week")}
                >
                  Last 7 days
                </div>
                <div
                  className={`filter-option ${
                    activeFilters.dateRange === "month"
                      ? "filter-option-active"
                      : ""
                  }`}
                  onClick={() => handleFilterChange("dateRange", "month")}
                >
                  Last 30 days
                </div>
              </div>

              <div className="filter-section">
                <div className="filter-section-title">Added By</div>
                {addedByOptions.map((person) => (
                  <div
                    key={person}
                    className={`filter-option ${
                      activeFilters.addedBy === person
                        ? "filter-option-active"
                        : ""
                    }`}
                    onClick={() => handleFilterChange("addedBy", person)}
                  >
                    {person}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {activeFilterCount > 0 && (
          <button className="clear-button" onClick={clearAllFilters}>
            <X size={14} />
            Clear filters
          </button>
        )}
      </div>

      {/* Active filter tags */}
      {activeFilterCount > 0 && (
        <div className="active-filters">
          {activeFilters.scoreRange && (
            <span className="filter-tag">
              Score: {activeFilters.scoreRange}
              <X
                size={14}
                className="filter-tag-close"
                onClick={() =>
                  handleFilterChange("scoreRange", activeFilters.scoreRange)
                }
              />
            </span>
          )}
          {activeFilters.dateRange && (
            <span className="filter-tag">
              Date: {activeFilters.dateRange}
              <X
                size={14}
                className="filter-tag-close"
                onClick={() =>
                  handleFilterChange("dateRange", activeFilters.dateRange)
                }
              />
            </span>
          )}
          {activeFilters.addedBy && (
            <span className="filter-tag">
              Added by: {activeFilters.addedBy}
              <X
                size={14}
                className="filter-tag-close"
                onClick={() =>
                  handleFilterChange("addedBy", activeFilters.addedBy)
                }
              />
            </span>
          )}
        </div>
      )}

      {/* Table */}
      <div className="table-wrapper" ref={scrollContainerRef}>
        <div style={{ height: totalHeight, position: "relative" }}>
          <table className="customers-table">
            <thead className="table-header">
              <tr>
                <th className="checkbox-col">
                  <input
                    type="checkbox"
                    checked={selectAll}
                    onChange={handleSelectAll}
                  />
                </th>
                <th
                  className="sortable-header customer-col"
                  onClick={() => handleSort("name")}
                >
                  CUSTOMER
                  {sortField === "name" && (
                    <span className="sort-indicator">
                      {sortDirection === "asc" ? " ↑" : " ↓"}
                    </span>
                  )}
                </th>
                <th
                  className="sortable-header email-col"
                  onClick={() => handleSort("email")}
                >
                  EMAIL
                  {sortField === "email" && (
                    <span className="sort-indicator">
                      {sortDirection === "asc" ? " ↑" : " ↓"}
                    </span>
                  )}
                </th>
                <th
                  className="sortable-header score-col"
                  onClick={() => handleSort("score")}
                >
                  SCORE
                  {sortField === "score" && (
                    <span className="sort-indicator">
                      {sortDirection === "asc" ? " ↑" : " ↓"}
                    </span>
                  )}
                </th>
                <th
                  className="sortable-header message-col"
                  onClick={() => handleSort("lastMessageAt")}
                >
                  LAST MESSAGE SENT AT
                  {sortField === "lastMessageAt" && (
                    <span className="sort-indicator">
                      {sortDirection === "asc" ? " ↑" : " ↓"}
                    </span>
                  )}
                </th>
                <th
                  className="sortable-header added-col"
                  onClick={() => handleSort("addedBy")}
                >
                  ADDED BY
                  {sortField === "addedBy" && (
                    <span className="sort-indicator">
                      {sortDirection === "asc" ? " ↑" : " ↓"}
                    </span>
                  )}
                </th>
              </tr>
            </thead>
          </table>

          <div style={{ transform: `translateY(${offsetY}px)` }}>
            <table className="customers-table">
              <tbody>
                {visibleCustomers.map((customer, index) => (
                  <tr
                    key={customer.id}
                    className={`table-row ${
                      selectedRows.has(customer.id) ? "table-row-selected" : ""
                    } ${
                      (visibleRange.start + index) % 2 === 0
                        ? "row-even"
                        : "row-odd"
                    }`}
                  >
                    <td className="checkbox-col">
                      <input
                        type="checkbox"
                        checked={selectedRows.has(customer.id)}
                        onChange={() => handleRowSelect(customer.id)}
                      />
                    </td>
                    <td className="customer-col">
                      <div className="customer-info">
                        <img
                          src={customer.avatar}
                          alt={customer.name}
                          className="avatar"
                        />
                        <div className="customer-details">
                          <div className="customer-name">{customer.name}</div>
                          <div className="customer-phone">{customer.phone}</div>
                        </div>
                      </div>
                    </td>
                    <td className="email-col">{customer.email}</td>
                    <td className="score-col">{customer.score}</td>
                    <td className="message-col">
                      {formatDate(customer.lastMessageAt)}
                    </td>
                    <td className="added-col">
                      <span className="added-by-icon">👤</span>
                      {customer.addedBy}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
