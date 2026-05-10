var Net = require('../../../utils/config/network');

Page({

  /**
   * 页面的初始数据
   */
  data: {

    laundryList: [
      {
        id: 1,
        building: 'A栋',
        floor: '1楼',
        status: '空闲',
        machineNumber: '001'
      }
      
    ]
  },

  onOpenLock: function (event) {
    var deviceId=event.currentTarget.dataset.deviceid;
    wx.setStorageSync('device', deviceId)
    wx.navigateTo({
      url: '/pages/fitness/index?deviceId='+deviceId,
    })
  },

  /**
   * 生命周期函数--监听页面加载
   */
  onLoad(options) {
    
    var selectedOrderData=wx.getStorageSync('selectedOrderData');
    var self=this;
    var param = {}

    param = {
      storeId: selectedOrderData.storeId,
      type:8
    }
   Net.requestP("api/lock/public/cmd", param, false, function (result) {
      console.log(result);

      if(result.code==200){
        if(result.data.length>=1){

          console.log(result.data[0].cmd)
          self.setData({
            //qrcodeContent: result.data[0].cmd,
            //selectId:result.data[0].id
          })
        }

        console.log(result.data)

        self.setData({
          laundryList: result.data
        })
          
      }
   })


  },

  /**
   * 生命周期函数--监听页面初次渲染完成
   */
  onReady() {

  },

  /**
   * 生命周期函数--监听页面显示
   */
  onShow() {

  },

  /**
   * 生命周期函数--监听页面隐藏
   */
  onHide() {

  },

  /**
   * 生命周期函数--监听页面卸载
   */
  onUnload() {

  },

  /**
   * 页面相关事件处理函数--监听用户下拉动作
   */
  onPullDownRefresh() {

  },

  /**
   * 页面上拉触底事件的处理函数
   */
  onReachBottom() {

  },

  /**
   * 用户点击右上角分享
   */
  onShareAppMessage() {

  },

  /**
   * 返回上一页
   */
  onNavBack() {
    wx.navigateBack();
  },

  /**
   * 开锁操作
   */
  unlockMachine(e) {
    const machineId = e.currentTarget.dataset.id;
    wx.showToast({
      title: `正在为洗衣机 ${machineId} 开锁`,
      icon: 'success',
      duration: 2000
    });
  }
})