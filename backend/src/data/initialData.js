export const initialServices = [
  { id: 'SRV-001', nombre: 'Cambio de aceite y filtro', categoria: 'Mantenimiento', descripcion: 'Cambio de aceite de motor y filtro según especificación del vehículo.', precio: 120, duracion: '45 min', activo: true },
  { id: 'SRV-002', nombre: 'Diagnóstico computarizado', categoria: 'Diagnóstico', descripcion: 'Escaneo de módulos electrónicos y lectura de códigos de avería.', precio: 90, duracion: '40 min', activo: true },
  { id: 'SRV-003', nombre: 'Alineación y balanceo', categoria: 'Llantas y dirección', descripcion: 'Revisión de geometría y balanceo para una conducción estable.', precio: 150, duracion: '60 min', activo: true },
  { id: 'SRV-004', nombre: 'Revisión del sistema de frenos', categoria: 'Frenos', descripcion: 'Inspección de pastillas, discos, líquido y funcionamiento del sistema.', precio: 110, duracion: '50 min', activo: true },
  { id: 'SRV-005', nombre: 'Afinamiento de motor', categoria: 'Mantenimiento', descripcion: 'Revisión de componentes de encendido y funcionamiento del motor.', precio: 220, duracion: '120 min', activo: true },
  { id: 'SRV-006', nombre: 'Revisión de batería y alternador', categoria: 'Electricidad', descripcion: 'Prueba de carga, batería y sistema de carga del vehículo.', precio: 65, duracion: '30 min', activo: true },
  { id: 'SRV-007', nombre: 'Mantenimiento de suspensión', categoria: 'Llantas y dirección', descripcion: 'Inspección de amortiguadores, bujes, rótulas y componentes asociados.', precio: 180, duracion: '90 min', activo: true },
  { id: 'SRV-008', nombre: 'Limpieza de inyectores', categoria: 'Motor', descripcion: 'Limpieza y revisión básica del sistema de inyección.', precio: 160, duracion: '90 min', activo: false },
];

export const initialClients = [
  { id: 'CLI-001', nombre: 'Carlos Mendoza', correo: 'carlos@example.com', telefono: '987 654 321' },
  { id: 'CLI-002', nombre: 'María Quispe', correo: 'maria@example.com', telefono: '956 123 456' },
  { id: 'CLI-003', nombre: 'Jorge Salazar', correo: 'jorge@example.com', telefono: '945 678 123' },
  { id: 'CLI-004', nombre: 'Ana Torres', correo: 'ana@example.com', telefono: '978 321 654' },
];

export const initialQuotes = [
  {
    id: 'COT-2026-1042', cliente: 'Carlos Mendoza', correo: 'carlos@example.com', telefono: '987 654 321', vehiculo: 'Toyota Corolla 2018', placa: 'ABC-123',
    items: [{ servicioId: 'SRV-001', nombre: 'Cambio de aceite y filtro', precio: 120, cantidad: 1 }, { servicioId: 'SRV-006', nombre: 'Revisión de batería y alternador', precio: 65, cantidad: 1 }],
    subtotal: 185, descuento: 0, igv: 33.3, total: 218.3, notas: 'Revisar también el estado de la batería.', estado: 'En revisión', fecha: '2026-10-13'
  },
  {
    id: 'COT-2026-1041', cliente: 'María Quispe', correo: 'maria@example.com', telefono: '956 123 456', vehiculo: 'Hyundai Accent 2021', placa: 'XYZ-482',
    items: [{ servicioId: 'SRV-002', nombre: 'Diagnóstico computarizado', precio: 90, cantidad: 1 }, { servicioId: 'SRV-004', nombre: 'Revisión del sistema de frenos', precio: 110, cantidad: 1 }],
    subtotal: 200, descuento: 0, igv: 36, total: 236, notas: 'Se enciende la luz de check engine.', estado: 'Aprobada', fecha: '2026-10-12'
  },
  {
    id: 'COT-2026-1040', cliente: 'Jorge Salazar', correo: 'jorge@example.com', telefono: '945 678 123', vehiculo: 'Kia Rio 2019', placa: 'LMN-765',
    items: [{ servicioId: 'SRV-003', nombre: 'Alineación y balanceo', precio: 150, cantidad: 1 }],
    subtotal: 150, descuento: 0, igv: 27, total: 177, notas: '', estado: 'Pendiente', fecha: '2026-10-10'
  },
  {
    id: 'COT-2026-1039', cliente: 'Ana Torres', correo: 'ana@example.com', telefono: '978 321 654', vehiculo: 'Suzuki Swift 2020', placa: 'PQR-219',
    items: [{ servicioId: 'SRV-005', nombre: 'Afinamiento de motor', precio: 220, cantidad: 1 }],
    subtotal: 220, descuento: 0, igv: 39.6, total: 259.6, notas: 'Disponible por las mañanas.', estado: 'Completada', fecha: '2026-10-08'
  },
];
