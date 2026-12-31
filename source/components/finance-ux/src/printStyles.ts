// Centralised print styles — applied via sx spread: sx={{ ...printStyles.resultPaper }}
// PRINT_ACCENT matches theme.palette.primary.main; update both if the brand colour changes.
const PRINT_ACCENT = '#1565c0';
const PRINT_ROW_BG = '#bbdefb';

export const printStyles = {
  /** Hide element when printing (form panels, PDF button, tabs) */
  hide: { '@media print': { display: 'none' } },

  /** Expand results column to full width once the form column is hidden */
  expandFull: { '@media print': { flexBasis: '100%', maxWidth: '100%' } },

  /** Accent top border on result Papers */
  resultPaper: { '@media print': { borderTop: `4px solid ${PRINT_ACCENT}` } },

  /** Remove scroll limit on TableContainers so the full table prints */
  tableContainer: { '@media print': { maxHeight: 'none', overflow: 'visible' } },

  /** Blue header row on printed tables */
  tableHead: { '@media print': { '& th': { backgroundColor: PRINT_ACCENT, color: '#ffffff' } } },

  /** Light-blue background on year/group summary rows */
  yearRow: { '@media print': { '& td': { backgroundColor: PRINT_ROW_BG } } },

  /** Remove border radius on printed result cards so edges align flush with page */
  card: { '@media print': { borderRadius: 0 } },
};
