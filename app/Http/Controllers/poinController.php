<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\akun;
use App\Models\dataSampah;
use Illuminate\Support\Facades\DB;

class poinController extends Controller
{
    public function getAllStats()
    {
        $userId = session('user_id');

        if (!$userId) {
            return response()->json([
                'success' => false,
                'poin' => 0,
                'total_botol' => 0,
                'total_berat' => 0,
            ]);
        }

        $user = akun::where('id_user', $userId)->first();

        $totalBotol = \App\Models\mencatat::join('data_sampah', 'mencatat.id_sampah', '=', 'data_sampah.id_sampah')
            ->where('mencatat.id_user', $userId)
            ->where('data_sampah.status_scan', 'success')
            ->sum('mencatat.jumlah_botol');

        $totalBerat = \App\Models\mencatat::join('data_sampah', 'mencatat.id_sampah', '=', 'data_sampah.id_sampah')
            ->where('mencatat.id_user', $userId)
            ->where('data_sampah.status_scan', 'success')
            ->sum('data_sampah.berat_botol');

        return response()->json([
            'success' => true,
            'poin' => $user->total_poin ?? 0,
            'total_botol' => $totalBotol ?? 0,
            'total_berat' => $totalBerat ?? 0,
            'nama' => $user->nama ?? '',
        ]);
    }

    public function getPoin()
    {
        $userId = session('user_id');

        if (!$userId) {
            return response()->json(['success' => false, 'poin' => 0]);
        }

        $user = akun::where('id_user', $userId)->first();

        return response()->json([
            'success' => true,
            'poin' => $user->total_poin ?? 0,
            'nama' => $user->nama ?? '',
        ]);
    }

    public function getTotalBotol()
    {
        $userId = session('user_id');

        if (!$userId) {
            return response()->json(['success' => false, 'total_botol' => 0]);
        }

        $totalBotol = \App\Models\mencatat::join('data_sampah', 'mencatat.id_sampah', '=', 'data_sampah.id_sampah')
            ->where('mencatat.id_user', $userId)
            ->where('data_sampah.status_scan', 'success')
            ->sum('mencatat.jumlah_botol');

        return response()->json(['success' => true, 'total_botol' => $totalBotol ?? 0]);
    }

    public function getTotalBerat()
    {
        $userId = session('user_id');

        if (!$userId) {
            return response()->json(['success' => false, 'total_berat' => 0]);
        }

        $totalBerat = \App\Models\mencatat::join('data_sampah', 'mencatat.id_sampah', '=', 'data_sampah.id_sampah')
            ->where('mencatat.id_user', $userId)
            ->where('data_sampah.status_scan', 'success')
            ->sum('data_sampah.berat_botol');

        return response()->json(['success' => true, 'total_berat' => $totalBerat ?? 0]);
    }

    public function getChartStats()
    {
        $userId = session('user_id');

        if (!$userId) {
            return response()->json([
                'success' => false,
                'labels' => [],
                'poin_data' => [],
                'botol_data' => [],
                'berat_data' => [],
            ]);
        }

        $hasData = \App\Models\mencatat::join('data_sampah', 'mencatat.id_sampah', '=', 'data_sampah.id_sampah')
            ->where('mencatat.id_user', $userId)
            ->where('data_sampah.status_scan', 'success')
            ->exists();

        if (!$hasData) {
            return response()->json([
                'success' => true,
                'labels' => ['Belum ada data'],
                'poin_data' => [0],
                'botol_data' => [0],
                'berat_data' => [0],
                'period_label' => 'Belum ada data scan',
            ]);
        }

        $endDate = \Carbon\Carbon::today();
        $startDate = $endDate->copy()->subDays(6);

        return $this->getDailyData($userId, $startDate, $endDate);
    }

    private function getDailyData($userId, $startDate, $endDate)
    {
        $labels = [];
        $poinData = [];
        $botolData = [];
        $beratData = [];

        $dailyData = \App\Models\mencatat::join('data_sampah', 'mencatat.id_sampah', '=', 'data_sampah.id_sampah')
            ->where('mencatat.id_user', $userId)
            ->where('data_sampah.status_scan', 'success')
            ->whereBetween('mencatat.tanggal', [$startDate->toDateString(), $endDate->toDateString()])
            ->select(
                DB::raw('mencatat.tanggal as tanggal'),
                DB::raw('SUM(data_sampah.poin_dapat) as total_poin'),
                DB::raw('SUM(mencatat.jumlah_botol) as total_botol'),
                DB::raw('SUM(data_sampah.berat_botol) as total_berat')
            )
            ->groupBy('mencatat.tanggal')
            ->orderBy('mencatat.tanggal', 'asc')
            ->get();

        $dataByDate = [];
        foreach ($dailyData as $item) {
            $dataByDate[$item->tanggal] = [
                'poin' => $item->total_poin,
                'botol' => $item->total_botol,
                'berat' => $item->total_berat,
            ];
        }

        $currentDate = $startDate->copy();
        while ($currentDate <= $endDate) {
            $dateStr = $currentDate->format('Y-m-d');
            $labels[] = $currentDate->format('d M');
            $poinData[] = isset($dataByDate[$dateStr]) ? (int) $dataByDate[$dateStr]['poin'] : 0;
            $botolData[] = isset($dataByDate[$dateStr]) ? (int) $dataByDate[$dateStr]['botol'] : 0;
            $beratData[] = isset($dataByDate[$dateStr]) ? (float) $dataByDate[$dateStr]['berat'] : 0;
            $currentDate->addDay();
        }

        $periodText = $startDate->format('d M Y') . ' - ' . $endDate->format('d M Y');

        return response()->json([
            'success' => true,
            'labels' => $labels,
            'poin_data' => $poinData,
            'botol_data' => $botolData,
            'berat_data' => $beratData,
            'period_label' => 'Periode: ' . $periodText . ' (' . count($labels) . ' hari)',
        ]);
    }

    public function getHistory()
    {
        $userId = session('user_id');

        if (!$userId) {
            return response()->json(['success' => false, 'data' => []]);
        }

        $histories = \App\Models\mencatat::join('data_sampah', 'mencatat.id_sampah', '=', 'data_sampah.id_sampah')
            ->where('mencatat.id_user', $userId)
            ->where('data_sampah.status_scan', 'success')
            ->select(
                'data_sampah.id_sampah',
                'data_sampah.berat_botol',
                'data_sampah.poin_dapat',
                'data_sampah.status_scan',
                'mencatat.jumlah_botol',
                'mencatat.tanggal as waktu_scan',
                'mencatat.waktu as jam_scan'
            )
            ->orderBy('mencatat.tanggal', 'desc')
            ->orderBy('mencatat.waktu', 'desc')
            ->limit(5)
            ->get();

        return response()->json(['success' => true, 'data' => $histories]);
    }

    public function getAllHistory()
    {
        $userId = session('user_id');

        if (!$userId) {
            return response()->json(['success' => false, 'data' => []]);
        }

        $histories = \App\Models\mencatat::join('data_sampah', 'mencatat.id_sampah', '=', 'data_sampah.id_sampah')
            ->where('mencatat.id_user', $userId)
            ->where('data_sampah.status_scan', 'success')
            ->select(
                'data_sampah.id_sampah',
                'data_sampah.berat_botol',
                'data_sampah.poin_dapat',
                'data_sampah.status_scan',
                'mencatat.jumlah_botol',
                'mencatat.tanggal as waktu_scan',
                'mencatat.waktu as jam_scan'
            )
            ->orderBy('mencatat.tanggal', 'desc')
            ->orderBy('mencatat.waktu', 'desc')
            ->get();

        return response()->json(['success' => true, 'data' => $histories]);
    }

    // ✅ INI YANG DIPERBAIKI: JOIN KE TABEL menukarkan DAN reward
    public function getAllHistoryReward()
    {
        $userId = session('user_id');

        if (!$userId) {
            return response()->json([
                'success' => false,
                'data' => [],
                'message' => 'User tidak login',
            ]);
        }

        try {
            $transaksis = DB::table('transaksi')
                ->leftJoin('menukarkan', 'transaksi.id_transaksi', '=', 'menukarkan.id_transaksi')
                ->leftJoin('reward', 'menukarkan.id_reward', '=', 'reward.id_reward')
                ->select(
                    'transaksi.id_transaksi',
                    'transaksi.tanggal_transaksi',
                    'transaksi.jam_transaksi',
                    'transaksi.poin_transaksi',
                    'transaksi.status_transaksi',
                    'menukarkan.jumlah_reward',
                    DB::raw('GROUP_CONCAT(reward.nama_reward SEPARATOR ", ") as reward_names')
                )
                ->where('transaksi.id_user', $userId)
                ->groupBy(
                    'transaksi.id_transaksi',
                    'transaksi.tanggal_transaksi',
                    'transaksi.jam_transaksi',
                    'transaksi.poin_transaksi',
                    'transaksi.status_transaksi',
                    'menukarkan.jumlah_reward'
                )
                ->orderBy('transaksi.tanggal_transaksi', 'desc')
                ->get();

            $history = [];

            foreach ($transaksis as $transaksi) {
                $carbonDate = \Carbon\Carbon::parse($transaksi->tanggal_transaksi);
                $carbonDate->locale('id');
                $tanggalFormatted = $carbonDate->translatedFormat('j F Y');

                $jamFormatted = $transaksi->jam_transaksi
                    ? substr($transaksi->jam_transaksi, 0, 5)
                    : '00:00';

                $rewardNames = $transaksi->reward_names ?? 'Penukaran Poin';
                $jumlah = $transaksi->jumlah_reward ?? 1;

                $history[] = [
                    'id' => $transaksi->id_transaksi,
                    'tanggal' => $tanggalFormatted,
                    'jam' => $jamFormatted,
                    'reward' => $rewardNames,
                    'jumlah' => $jumlah,
                    'total_poin' => $transaksi->poin_transaksi,
                    'status' => $transaksi->status_transaksi == 0 ? 'pending' : 'disetujui',
                ];
            }

            return response()->json([
                'success' => true,
                'data' => $history,
                'total' => count($history),
            ]);
        } catch (\Exception $e) {
            \Log::error('Error getAllHistoryReward: ' . $e->getMessage());

            return response()->json([
                'success' => false,
                'data' => [],
                'message' => $e->getMessage(),
            ]);
        }
    }
}