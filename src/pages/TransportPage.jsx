import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Bus, MapPin } from 'lucide-react';
import api from '../api/client';
import { Badge, Card, Input, Modal, PageHeader, Pagination, SearchInput, Select, usePagination } from '../components/UI';
import { useAuth } from '../context/AuthContext';

export default function TransportPage() {
  const { can } = useAuth();
  const [vehicles, setVehicles] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [search, setSearch] = useState('');
  const [vehModal, setVehModal] = useState(false);
  const [vehForm, setVehForm] = useState({
    vehicleNumber: '',
    type: 'School Bus',
    capacity: 40,
    driverName: '',
    driverPhone: '',
  });
  const [routeModal, setRouteModal] = useState(false);
  const [routeForm, setRouteForm] = useState({
    routeName: '',
    vehicleId: '',
    stops: [{ stopName: '', pickupTime: '07:15 AM', dropTime: '02:15 PM', monthlyFee: 1000 }],
  });

  const loadData = async () => {
    const [vRes, rRes] = await Promise.all([
      api.get('/transport/vehicles'),
      api.get('/transport/routes'),
    ]);
    setVehicles(vRes.data);
    setRoutes(rRes.data);
  };

  useEffect(() => {
    loadData();
  }, []);

  const q = search.trim().toLowerCase();
  const filteredVehicles = useMemo(
    () =>
      vehicles.filter(
        (v) =>
          !q ||
          v.vehicleNumber?.toLowerCase().includes(q) ||
          v.driverName?.toLowerCase().includes(q) ||
          v.type?.toLowerCase().includes(q)
      ),
    [vehicles, q]
  );
  const filteredRoutes = useMemo(
    () =>
      routes.filter(
        (r) =>
          !q ||
          r.routeName?.toLowerCase().includes(q) ||
          r.vehicleId?.vehicleNumber?.toLowerCase().includes(q) ||
          (r.stops || []).some((s) => s.stopName?.toLowerCase().includes(q))
      ),
    [routes, q]
  );
  const vehPag = usePagination(filteredVehicles, 20);
  const routePag = usePagination(filteredRoutes, 20);

  const saveVehicle = async (e) => {
    e.preventDefault();
    await api.post('/transport/vehicles', vehForm);
    setVehModal(false);
    loadData();
  };

  const saveRoute = async (e) => {
    e.preventDefault();
    await api.post('/transport/routes', routeForm);
    setRouteModal(false);
    loadData();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Transport Management"
        subtitle="Vehicles, drivers, route & stop management, transport fees & maintenance logs"
        actions={
          can('transport', 'create') && (
            <div className="flex gap-2">
              <button
                onClick={() => setRouteModal(true)}
                className="rounded-lg border border-blue-300 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-800"
              >
                + Add Route
              </button>
              <button
                onClick={() => setVehModal(true)}
                className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-bold text-slate-950"
              >
                <Plus className="h-4 w-4" /> Add Vehicle
              </button>
            </div>
          )
        }
      />

      <SearchInput
        value={search}
        onChange={(v) => {
          setSearch(v);
          vehPag.setPage(1);
          routePag.setPage(1);
        }}
        placeholder="Search vehicle, driver, route, stop..."
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {vehPag.paginatedItems.map((v) => (
          <Card key={v._id} className="p-4">
            <div className="flex justify-between">
              <div className="flex items-center gap-2 font-bold text-slate-900">
                <Bus className="h-5 w-5 text-amber-600" /> {v.vehicleNumber}
              </div>
              <Badge variant="success">{v.status}</Badge>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {v.type} • Capacity: {v.capacity} Seats
            </p>
            <p className="mt-1 text-xs text-slate-700">
              Driver: <strong>{v.driverName}</strong> ({v.driverPhone})
            </p>
          </Card>
        ))}
      </div>
      <Pagination
        page={vehPag.page}
        totalPages={vehPag.totalPages}
        totalItems={vehPag.totalItems}
        onPageChange={vehPag.setPage}
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {routePag.paginatedItems.map((r) => (
          <Card key={r._id} className="p-4">
            <div className="flex justify-between">
              <h3 className="font-bold text-slate-900">{r.routeName}</h3>
              <Badge variant="info">{r.vehicleId?.vehicleNumber || 'No Vehicle'}</Badge>
            </div>
            <div className="mt-3 space-y-1.5">
              {(r.stops || []).map((st, i) => (
                <div key={i} className="flex items-center justify-between rounded bg-slate-50 px-3 py-1.5 text-xs">
                  <span className="flex items-center gap-1 font-medium">
                    <MapPin className="h-3.5 w-3.5 text-blue-600" /> {st.stopName}
                  </span>
                  <span className="text-slate-500">
                    {st.pickupTime} • ₹{st.monthlyFee}/mo
                  </span>
                </div>
              ))}
            </div>
          </Card>
        ))}
      </div>
      <Pagination
        page={routePag.page}
        totalPages={routePag.totalPages}
        totalItems={routePag.totalItems}
        onPageChange={routePag.setPage}
      />

      <Modal open={vehModal} onClose={() => setVehModal(false)} title="Add School Vehicle">
        <form onSubmit={saveVehicle} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Vehicle Number"
              required
              value={vehForm.vehicleNumber}
              onChange={(e) => setVehForm({ ...vehForm, vehicleNumber: e.target.value })}
            />
            <Input
              label="Type"
              value={vehForm.type}
              onChange={(e) => setVehForm({ ...vehForm, type: e.target.value })}
            />
            <Input
              label="Seat Capacity"
              type="number"
              value={vehForm.capacity}
              onChange={(e) => setVehForm({ ...vehForm, capacity: Number(e.target.value) })}
            />
            <Input
              label="Driver Name"
              value={vehForm.driverName}
              onChange={(e) => setVehForm({ ...vehForm, driverName: e.target.value })}
            />
            <Input
              label="Driver Phone"
              value={vehForm.driverPhone}
              onChange={(e) => setVehForm({ ...vehForm, driverPhone: e.target.value })}
            />
          </div>
          <button type="submit" className="rounded-lg bg-[#0B2447] px-5 py-2 text-xs font-semibold text-white">
            Save Vehicle
          </button>
        </form>
      </Modal>

      <Modal open={routeModal} onClose={() => setRouteModal(false)} title="Add Transport Route">
        <form onSubmit={saveRoute} className="space-y-3">
          <Input
            label="Route Name"
            required
            value={routeForm.routeName}
            onChange={(e) => setRouteForm({ ...routeForm, routeName: e.target.value })}
          />
          <Select
            label="Assign Vehicle"
            value={routeForm.vehicleId}
            onChange={(e) => setRouteForm({ ...routeForm, vehicleId: e.target.value })}
          >
            <option value="">Select Vehicle</option>
            {vehicles.map((v) => (
              <option key={v._id} value={v._id}>
                {v.vehicleNumber}
              </option>
            ))}
          </Select>
          {routeForm.stops.map((s, idx) => (
            <div key={idx} className="grid grid-cols-3 gap-2">
              <Input
                label="Stop Name"
                value={s.stopName}
                onChange={(e) => {
                  const next = [...routeForm.stops];
                  next[idx].stopName = e.target.value;
                  setRouteForm({ ...routeForm, stops: next });
                }}
              />
              <Input
                label="Pickup Time"
                value={s.pickupTime}
                onChange={(e) => {
                  const next = [...routeForm.stops];
                  next[idx].pickupTime = e.target.value;
                  setRouteForm({ ...routeForm, stops: next });
                }}
              />
              <Input
                label="Monthly Fee (₹)"
                type="number"
                value={s.monthlyFee}
                onChange={(e) => {
                  const next = [...routeForm.stops];
                  next[idx].monthlyFee = Number(e.target.value);
                  setRouteForm({ ...routeForm, stops: next });
                }}
              />
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              setRouteForm({
                ...routeForm,
                stops: [
                  ...routeForm.stops,
                  { stopName: '', pickupTime: '07:30 AM', dropTime: '02:30 PM', monthlyFee: 1000 },
                ],
              })
            }
            className="text-xs font-semibold text-blue-700"
          >
            + Add Another Stop
          </button>
          <div>
            <button type="submit" className="rounded-lg bg-[#0B2447] px-5 py-2 text-xs font-semibold text-white">
              Save Route
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
