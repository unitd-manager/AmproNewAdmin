import React, { useState, useEffect } from 'react';
import * as Icon from 'react-feather';
import pdfMake from 'pdfmake';
import pdfFonts from 'pdfmake/build/vfs_fonts';
import PropTypes from 'prop-types';
import moment from 'moment';
import api from '../../constants/api';
import message from '../Message';
import PdfFooter from './PdfFooter';
import PdfHeader from './PdfHeader';

const PdfGoodsReturnList = ({ id }) => {
  PdfGoodsReturnList.propTypes = {
    id: PropTypes.arrayOf(PropTypes.any).isRequired,
  };

  const [hfdata, setHeaderFooterData] = useState([]);
  const [loading, setLoading] = useState(false);
  const taxRate = 0.09;

  useEffect(() => {
    api.get('/setting/getSettingsForCompany').then((res) => {
      setHeaderFooterData(res.data.data || []);
    });
  }, []);

  const findCompany = (key) => {
    const filteredResult = hfdata?.find((e) => e.key_text === key);
    return filteredResult?.value || '';
  };

  const handlePrint = async () => {
    setLoading(true);
    try {
      const salesOrderResponses = await Promise.all(
        id.map(orderId => api.post('/purchaseorder/getGoodsReceiptById', { goods_receipt_id: orderId }))
      );
      const lineItemResponses = await Promise.all(
        id.map(orderId => api.post('/purchaseorder/getGrProductByGoodsReceiptId', { goods_receipt_id: orderId }))
      );

      const allSalesOrders = salesOrderResponses.flatMap(res =>
        (res.data.data || []).map(item => ({ ...item, goods_receipt_id: String(item.goods_receipt_id) }))
      );

      const allLineItems = lineItemResponses.flatMap((res, index) =>
        (res.data.data || []).map(item => ({
          ...item,
          goods_receipt_id: String(id[index]),
        }))
      );

     

      openPdf(allSalesOrders, allLineItems);
    } catch (error) {
      console.error('Error generating PDF:', error);
      message('Error generating PDF', 'error');
    }
    setLoading(false);
  };

  const openPdf = (allSalesOrders, allLineItems) => {
    const invoiceGroups = {};
    allLineItems.forEach(item => {
      const header = allSalesOrders.find(
        s => String(s.goods_receipt_id) === String(item.goods_receipt_id)
      );
      if (!invoiceGroups[item.goods_receipt_id]) {
        invoiceGroups[item.goods_receipt_id] = {
          items: [],
          invoice_code: header?.tran_no || '',
          invoice_date: header?.tran_date || '',
          headerData: header || {}
        };
      }
      invoiceGroups[item.goods_receipt_id].items.push(item);
    });

    const allContent = [];
    const invoiceIds = Object.keys(invoiceGroups);

    invoiceIds.forEach((invoiceId, index) => {
      const invoiceData = invoiceGroups[invoiceId];
      const invoiceItems = invoiceData.items;
      const currentSalesOrder = allSalesOrders.find(order => String(order.goods_receipt_id) === invoiceId) || allSalesOrders[0] || {};
      
      // Calculate subtotal for this invoice
      const invoiceSubtotal = invoiceItems.reduce(
        (sum, item) => sum + Number(item.total || 0),
        0
      );

      const invoiceGst = Number((invoiceSubtotal * taxRate).toFixed(2));
      const invoiceTotalWithGst = Number((invoiceSubtotal + invoiceGst).toFixed(2));
      // Create table rows for this invoice's items
      const productItems = [
        [
          { text: 'No', style: 'tableHead' },
          { text: 'Description', style: 'tableHead' },
          { text: 'Uom', style: 'tableHead' },
          { text: 'CTN', style: 'tableHead' },
          { text: 'PCS', style: 'tableHead' },
          { text: 'F.O.C', style: 'tableHead' },
          { text: 'C/PRI', style: 'tableHead' },
          { text: 'U/PRI', style: 'tableHead' },
          { text: 'Amount', style: 'tableHead' },
        ],
      ];

      invoiceItems.forEach((item, itemIndex) => {
        productItems.push([
          { text: `${itemIndex + 1}`, style: 'tableBody' },
          { text: `${item.product_name || ''}`, style: 'tableBody' },
          { text: `${item.unit || ''}`, style: 'tableBody' },
          { text: `${item.carton_qty || ''}`, style: 'tableBody' },
          { text: `${item.loose_qty || ''}`, style: 'tableBody' },
          { text: `${item.foc_qty || ''}`, style: 'tableBody' },
          { text: `${item.carton_price || ''}`, style: 'tableBody' },
          { text: `${item.wholesale_price || ''}`, style: 'tableBody' },
          { text: Number(item.total || 0).toFixed(2), style: 'tableBody' },
        ]);
      });

      // Add page break between invoices, except for the first one
      if (index > 0) {
        allContent.push({ text: '', pageBreak: 'before' });
      }

      // Add invoice header and content
      allContent.push(
        {
          columns: [
            { width: '*', text: '' }, // left spacer
            {
              width: 'auto',
              table: {
                widths: ['auto'],
                body: [
                  [
                    {
                      text: 'Sole Distributors : Danish Food, Dekko Food, Pran Food',
                      style: 'textSize',
                      alignment: 'center',
                      margin: [5, 5, 5, 5],
                      bold: true,
                    },
                  ],
                ],
              },
              layout: {
                hLineWidth: () => 0.5,
                vLineWidth: () => 0.5,
                hLineColor: () => '#000000',
                vLineColor: () => '#000000',
              },
            },
            { width: '*', text: '' } // right spacer
          ],
          margin: [0, 0, 0, 15]
        },
        
        {
          columns: [
            {
              width: '50%',
              table: {
                widths: ['*'],
                body: [
                  [
                    { text: 'Customer Address:', bold: true }
                  ],
                  [
                    {
                      text: [
  invoiceData.headerData.company_name ||
  invoiceData.headerData.supplier_name ||
  '', '\n',
  invoiceData.headerData.contact_address1 ||
  invoiceData.headerData.address_street ||
  '', '\n',
  invoiceData.headerData.contact_address2 ||
  invoiceData.headerData.address_down ||
  '', '\n',
  invoiceData.headerData.country ||
  invoiceData.headerData.address_country ||
  '', '\n',
  invoiceData.headerData.postal_code ||
  invoiceData.headerData.address_po_code ||
  '', '\n',
],
                      margin: [8, 4, 0, 4],
                    }
                  ]
                ]
              },
              layout: {
                hLineWidth: (i, node) => (i === 0 || i === node.table.body.length ? 1 : 1),
                vLineWidth: (i, node) => (i === 0 || i === node.table.widths.length ? 0.5 : 0),
                hLineColor: () => '#000000',
                vLineColor: () => '#000000'
              },
              style: 'textSize'
            },
            
            {
              width: '50%',
              stack: [
                {
                  table: {
                    widths: ['30%', '65%'],
                    body: [
                      [
                        { text: 'TRAN NO', margin: [5, 3, 5, 3] },
                        { text: invoiceData.invoice_code || '', margin: [5, 3, 5, 3] }
                      ],
                      [
                        { text: 'TRAN DATE', margin: [5, 3, 5, 3] },
                        { text: invoiceData.invoice_date ? moment(invoiceData.invoice_date).format('DD-MM-YYYY') : '', margin: [5, 3, 5, 3] }
                      ],
                     [
  { text: 'TERMS', margin: [5, 3, 5, 3] },
  { text: invoiceData.headerData.delivery_terms || currentSalesOrder.terms || '', margin: [5, 3, 5, 3] }
],
[
  { text: 'PAGE', margin: [5, 3, 5, 3] },
  { text: `${index + 1} of ${invoiceIds.length}`, margin: [5, 3, 5, 3] }
],
[
  { text: 'AGENT NAME', margin: [5, 3, 5, 3] },
  { text: invoiceData.headerData.company_name || invoiceData.headerData.salesman_name || currentSalesOrder.agent_name || '', margin: [5, 3, 5, 3] }
],
                    ]
                  },
                  layout: {
                    hLineWidth(i, node) {
                      return i === 0 || i === node.table.body.length ? 0.5 : 0;
                    },
                    vLineWidth(i, node) {
                      return i === 0 || i === node.table.widths.length ? 0.5 : 1;
                    },
                    hLineColor() {
                      return '#000000';
                    },
                    vLineColor() {
                      return '#000000';
                    }
                  },
                  style: 'textSize',
                }
              ]
            },
          ],
          columnGap: 10,
          margin: [0, 0, 0, 15],
        },
        
        {
          layout: {
            hLineWidth: (i) => (i === 0 || i === 1) ? 1 : 0,
            vLineWidth: () => 1,
            hLineColor: () => '#000',
            vLineColor: () => '#000',
            fillColor: (rowIndex) => {
              return rowIndex === 0 ? '#f2f2f2' : null; // light gray header
            },
          },
          table: {
            headerRows: 1,
            widths: ['auto', '*', 'auto', 'auto', 'auto', 'auto', 'auto', 'auto', 'auto'], // Adjust column widths
            body: productItems,
          },
        },
        {
          table: {
            widths: ['60%', '20%', '20%'],
            body: [
              [
                {
                  text: 'Remarks:\n',
                  bold: true,
                  colSpan: 1,
                  rowSpan: 3,
                  margin: [5, 5, 5, 5],
                },
                { text: 'Subtotal   :', bold: true, alignment: 'center', margin: [5, 5, 5, 5] },
                { text: invoiceSubtotal.toLocaleString('en-IN', { minimumFractionDigits: 2 }), alignment: 'right', margin: [5, 5, 5, 5] }
              ],
              [
                {}, // empty cell due to rowspan
                { text: 'GST  :', bold: true, alignment: 'center', margin: [5, 5, 5, 5] },
                { text: invoiceGst.toLocaleString('en-IN', { minimumFractionDigits: 2 }), alignment: 'right', margin: [5, 5, 5, 5] }
              ],
              [
                {}, // empty cell due to rowspan
                { text: 'Net Total  :', bold: true, alignment: 'center', margin: [5, 5, 5, 5] },
                { text: invoiceTotalWithGst.toLocaleString('en-IN', { minimumFractionDigits: 2 }), alignment: 'right', margin: [5, 5, 5, 5] }
              ]
            ]
          },
          layout: {
            hLineWidth: (i, node) => (i === 0 || i === node.table.body.length ? 0.5 : 0),
            vLineWidth: (i, node) => (i === 0 || i === node.table.widths.length ? 0.5 : 0),
            hLineColor: () => '#000000',
            vLineColor: () => '#000000',
          },
          style: 'textSize',
          margin: [0, 0, 0, 10],
        },
        {
          text: 'E. & O. E.',
          alignment: 'center', // or 'right' or 'center' as needed
          margin: [0, 5, 0, 0],
          style: 'textSize'
        },
        {
          margin: [0, 80, 0, 0], // space from totals
          columns: [
            {
              width: '50%',
              stack: [
                { text: '________________________________________________', margin: [0, 0, 0, 10]},
                { text: 'Good Received in Good condition', italics: true, alignment: 'center',fontSize: 8 },
                { text: 'Customer Authorised Signature and' , italics: true, alignment: 'center', fontSize: 8},
                { text: 'company stamp', italics: true, alignment: 'center', fontSize: 8 },
              ],
              style: 'textSize',
            },
            {
              width: '50%',
              alignment: 'left',
              stack: [
                { text: '________________________________________________', margin: [0, 0, 0, 10]},
                { text: 'for AMPRO PTE LTD', alignment: 'center', fontSize: 8  },
              ],
              style: 'textSize',
            },
          ],
        }
      );
    });

    const dd = {
      pageSize: 'A4',
      pageMargins: [40, 150, 40, 80], // Adjust margins as needed
      header: PdfHeader({ findCompany }), // Assuming your header needs company info
      footer: PdfFooter, // Assuming you have a standard footer
      content: allContent,
      styles: {
        header: {
          fontSize: 18,
          bold: true,
        },
        subheader: {
          fontSize: 14,
          bold: true,
        },
        tableHead: {
          bold: true,
          fontSize: 10,
          color: 'black',
          
        },
        tableBody: {
          fontSize: 9,
        },
        textSize: {
          fontSize: 10,
        },
      },
    };

    console.log('PDF definition:', dd);

    // Create the PDF document
    pdfMake.vfs = pdfFonts.vfs || (pdfFonts.pdfMake && pdfFonts.pdfMake.vfs);
    pdfMake.createPdf(dd).open();
  };
  
  return (
    <button type="button" onClick={handlePrint} disabled={loading} style={{ background: 'none', border: 'none', cursor: loading ? 'wait' : 'pointer', padding: 0 }}>
      <Icon.Printer size={16} />
    </button>
  );
};

export default PdfGoodsReturnList;