import express, { Application, Request, Response, Router } from "express";
import { executeDbQuery } from "../db";
export default class PatientQuries{
    private router: Router = express.Router();

    constructor(private app: Application) {
      app.use("/api/PatientQuries", this.router); 
      
      this.router.get("/getOPDetailsByMobile", this.getOPDetailsByMobile.bind(this));
      this.router.get("/getOPPHDetailsByMobile", this.getOPPHDetailsByMobile.bind(this));
      this.router.post("/insertMachineData", this.InsertMachineData.bind(this));
      this.router.post("/InserthemMachineData", this.InsertMachineDatahem.bind(this));
      
    }


    async getOPDetailsByMobile(req: Request, res: Response): Promise<void> {
        const { Mobileno } = req.query;
        const sql = `SELECT CASE WHEN OP.BILLTYPE='OC' THEN 'CONSULTATION RECEIPT' WHEN  OP.BILLTYPE='OB' THEN 'INVESTIGATION RECEIPT' END AS RECEIPT_TYPE ,PM.PATIENT_NAME,PM.Mobile,PM.Age,PM.Gender,DM.Firstname AS DOCTOR,
        PM.PATIENTMR_NO AS MRNO,OP.BILLNO,OP.BILLDATE,ISNULL(BP.WHATSAPP_URL,'')  AS WHATSAPP_URL FROM OPD_BILLMST OP
        INNER JOIN PATIENT_MASTER PM ON PM.PATIENTMR_NO=OP.MEDRECNO
        INNER JOIN Mst_DoctorMaster DM ON DM.CODE=OP.DOCTCD
        INNER JOIN OPBILL_PRINT BP ON BP.TRANNO=OP.BILLNO
        WHERE PM.MOBILE like @Mobile
        ORDER BY OP.BILLTYPE`;
        const params = { Mobile:`%${Mobileno}%` };
    
        try {
          const { records } = await executeDbQuery(sql, params, { query: sql, params });
          if (!records.length) {
            res.json({ status: 2, result: "No record found" });
            return;
          }
          res.json({ status: 0, result: records });
        } catch (err: any) {
          res.json({ status: 1, result: err.message });
        }
      }
      async getOPPHDetailsByMobile(req: Request, res: Response): Promise<void> {
        const { Mobileno } = req.query;
        const sql = `SELECT'PHARMACY RECEIPT' RECEIPT_TYPE ,PM.PATIENT_NAME,PM.Mobile,PM.Age,PM.Gender,DM.Firstname AS DOCTOR,
        PM.PATIENTMR_NO AS MRNO,OP.TRANNO,OP.TRANDATE,ISNULL(BP.WHATSAPP_URL,'')  AS WHATSAPP_URL  FROM INV_CASHSALEMST OP
        INNER JOIN PATIENT_MASTER PM ON PM.PATIENTMR_NO=OP.MEDRECNO
        INNER JOIN Mst_DoctorMaster DM ON DM.CODE=OP.PRESCBY
        INNER JOIN CASHSALE_PRINT BP ON BP.TRANNO=OP.TRANNO
        WHERE PM.MOBILE LIKE @Mobile`;
        const params = { Mobile: `%${Mobileno}%` };
    
        try {
          const { records } = await executeDbQuery(sql, params, { query: sql, params });
          if (!records.length) {
            res.json({ status: 2, result: "No record found" });
            return;
          }
          res.json({ status: 0, result: records });
        } catch (err: any) {
          res.json({ status: 1, result: err.message });
        }
      }

      async InsertMachineData(req: Request, res: Response): Promise<void> {
        const { MACHINEID, SAMPLENO, TESTCODE, INVESTCODE, RESULT} = req.body;
       
        const insertSql = `INSERT INTO DGMCHRSLT (MACHINEID, SAMPLENO, TESTCODE, INVESTCODE, RESULT,RUNDATE,CREATEDON) VALUES (@MACHINEID,@SAMPLENO, @TESTCODE, @INVESTCODE, @RESULT, getdate(),getdate())`;
        const params = { MACHINEID, SAMPLENO, TESTCODE, INVESTCODE, RESULT };
    
        try {
        
    
          // Insert new record
          const { rowsAffected } = await executeDbQuery(insertSql, params);
          
          if (rowsAffected[0] === 1) {
            res.json({ status: 0, result: "Inserted successfully" });
          } else {
            res.json({ status: 1, result: "Insert failed" });
          }
        } catch (err: any) {
          res.json({ status: 1, result: err.message });
        }
      }
      async InsertMachineDatahem(req: Request, res: Response): Promise<void> {
        const input: any = req.body;
  const sampleInfo = input.sample_info;
  const results = input.sample_results;
const machineId='1005';
  // Basic validation
  if (!sampleInfo?.ID || !results) {
    res.status(400).json({ success: false, message: 'Invalid input structure' });
    return;
  }

  // Mapping test names to test codes
  const testMapping: Record<string, { TESTCODE: string; INVESTCODE: string; INTERFACEID: string }> = {
    RBC: { TESTCODE: 'SR0026', INVESTCODE: 'CL1042', INTERFACEID: 'RBC' },
    MCV: { TESTCODE: 'SR0031', INVESTCODE: 'CL1100', INTERFACEID: 'MCV' },
    MCH: { TESTCODE: 'SR0031', INVESTCODE: 'CL1101', INTERFACEID: 'MCH' },
    HCT: { TESTCODE: 'SR0031', INVESTCODE: 'CL1098', INTERFACEID: 'HCT' },
    MCHC: { TESTCODE: 'SR0031', INVESTCODE: 'CL1102', INTERFACEID: 'MCHC' },
    RDWR: { TESTCODE: 'SR0031', INVESTCODE: 'CL1099', INTERFACEID: 'RDW' },
    PLT: { TESTCODE: 'SR0031', INVESTCODE: 'CL1045', INTERFACEID: 'PLT' },
    GR: { TESTCODE: 'SR0031', INVESTCODE: 'CL1046', INTERFACEID: 'Neutrophil' },
    LR: { TESTCODE: 'SR0031', INVESTCODE: 'CL1047', INTERFACEID: 'Lymphocytes' },
    HGB: { TESTCODE: 'SR0026', INVESTCODE: 'CL1041', INTERFACEID: 'HGB' },
    WBC: { TESTCODE: 'SR0026', INVESTCODE: 'CL1044', INTERFACEID: 'WBC' },
  };



  try {
    for (const testName in results) {
      const resultValue = results[testName];

      if (!testMapping[testName]) continue;

      const { TESTCODE, INVESTCODE, INTERFACEID } = testMapping[testName];

      // Insert into Hematologysamplerslt table
      const insertSampleResultSQL1= `
        INSERT INTO Hematologysamplerslt (machineid, sampleno, testcode, investcode, result, rundate, createdon)
        VALUES (@machineid, @sampleno, @testcode, @investcode, @result, @rundate, @createdon)
      `;
const insertSampleResultSQL = `INSERT INTO DGMCHRSLT (MACHINEID, SAMPLENO, TESTCODE, INVESTCODE, RESULT,RUNDATE,CREATEDON) VALUES (@machineid, @sampleno, @testcode, @investcode, @result, getdate(),getdate())`;
      const sampleParams = {
        machineid: machineId,
        sampleno: sampleInfo.ID,
        testcode: TESTCODE,
        investcode: INVESTCODE,
        result: resultValue
      };

      await executeDbQuery(insertSampleResultSQL, sampleParams);

      // Insert into Hematologysampleinvrl table
      // const insertInvrlSQL = `
      //   INSERT INTO Hematologysampleinvrl (eqpmntcd, interfacecd, testcode, investcode, interface_id)
      //   VALUES (@eqpmntcd, @interfacecd, @testcode, @investcode, @interface_id)
      // `;

      // const invrlParams = {
      //   eqpmntcd: machineId,
      //   interfacecd: interfaceCode,
      //   testcode: TESTCODE,
      //   investcode: INVESTCODE,
      //   interface_id: INTERFACEID,
      // };

      // await executeDbQuery(insertInvrlSQL, invrlParams);
    }

    res.json({ success: true, message: 'Sample results stored successfully.' });

  } catch (err: any) {
    console.error('Error saving hematology data:', err);
    res.status(500).json({ success: false, message: err.message || 'Internal Server Error' });
  }
      }
      async InsertMachineDatahem1(req: Request, res: Response): Promise<void> {
        const input:any = req.body;
       

       let data={MACHINEID:'155',SAMPLENO:input.sample_info.ID,TESTCODE:input.sample_results.RBC,INVESTCODE:input.sample_results.RBC,RESULT:input.sample_results.RBC

        }
        const insertSql = `INSERT INTO DGMCHRSLT (MACHINEID, SAMPLENO, TESTCODE, INVESTCODE, RESULT,RUNDATE,CREATEDON) VALUES (@MACHINEID,@SAMPLENO, @TESTCODE, @INVESTCODE, @RESULT, getdate(),getdate())`;
        // const params = { '155', input.sample_info.ID, input.sample_results[0], input.sample_results[0], input.sample_results.RBC };
    
        try {
        
    
          // Insert new record
          const { rowsAffected } = await executeDbQuery(insertSql, data);
          
          if (rowsAffected[0] === 1) {
            res.json({ status: 0, result: "Inserted successfully" });
          } else {
            res.json({ status: 1, result: "Insert failed" });
          }

          // res.json({ status: 0, result: input });
        } catch (err: any) {
          res.json({ status: 1, result: err.message });
        }
      }


}